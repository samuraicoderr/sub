from __future__ import annotations

import hashlib
import hmac
import itertools
import json
import logging
from datetime import timedelta

import requests
from celery import shared_task
from django.db import transaction
from django.utils import timezone

from .integrations.mandates import MandatesIntegration
from .models import PaymentMethod

logger = logging.getLogger(__name__)


def _get_dunning_retry_delay(retry_delays_days: list[int], attempt_number: int) -> int:
    """Return the delay in days for the given attempt number (1-indexed)."""
    index = min(attempt_number - 1, len(retry_delays_days) - 1)
    return retry_delays_days[index]


def _is_nomad_success(response: dict) -> bool:
    """Return True when Nomba returns a success code."""
    return str(response.get("code", "")) == "00"


def _extract_nomad_reference(response: dict) -> str:
    """Best-effort extraction of a Nomba reference from a response payload."""
    data = response.get("data", {}) or {}
    for key in ("mandateId", "transactionId", "reference", "orderReference"):
        value = data.get(key)
        if value:
            return str(value)
    return ""


def _execute_charge(*, organization, payment, payment_method):
    """
    Attempt an automated charge for the given payment.

    Currently supports:
      - Mandate debit when payment_method.type == "mandate" and
        metadata contains "mandate_id".

    Card and bank_debit automated recurring charges are not supported by the
    current Nomba client surface (checkout requires customer interaction). They
    are treated as a failed charge with a clear failure message.
    """

    if payment_method.type == PaymentMethod.MethodType.MANDATE:
        mandate_id = payment_method.metadata.get("mandate_id")
        if not mandate_id:
            return {
                "code": "sub_missing_mandate",
                "description": "Mandate payment method is missing mandate_id in metadata.",
            }
        adapter = MandatesIntegration(organization)
        return adapter.debit_mandate(
            {"mandateId": mandate_id, "amount": f"{payment.amount / 100:.2f}"}
        )

    if payment_method.type == PaymentMethod.MethodType.CARD:
        return {
            "code": "sub_card_auto_charge_unsupported",
            "description": (
                "Automated recurring card charges require a tokenized charge endpoint. "
                "Current Nomba integration only supports interactive checkout flows."
            ),
        }

    if payment_method.type == PaymentMethod.MethodType.BANK_DEBIT:
        return {
            "code": "sub_bank_debit_auto_charge_unsupported",
            "description": (
                "Automated bank debit charges require a direct debit mandate. "
                "Please attach a mandate payment method."
            ),
        }

    return {
        "code": "sub_unknown_payment_method",
        "description": f"Unsupported payment method type: {payment_method.type}",
    }


def _queue_webhook_event(organization, event_type: str, payload: dict):
    """Create pending WebhookEvent records for every active endpoint."""
    from .models import WebhookEndpoint, WebhookEvent

    for endpoint in WebhookEndpoint.objects.filter(
        organization=organization, is_active=True
    ):
        WebhookEvent.objects.create(
            organization=organization,
            event_type=event_type,
            payload=payload,
            endpoint_url=endpoint.url,
            signature="",
        )


def _mark_dunning_outcome(*, attempt, success: bool, payment, organization):
    """
    Update a DunningAttempt after a charge attempt and either schedule the next
    retry or exhaust the subscription.

    This helper lives outside the service classes because it coordinates a task
    that needs to both mark the current attempt and create the next one in one
    atomic unit.
    """
    from .models import DunningAttempt, Subscription
    from .services import (
        DunningService,
        InvoiceService,
        PaymentService,
        SettlementService,
    )

    now = timezone.now()
    retry_settings = organization.retry_settings
    retry_delays_days = retry_settings.get("retry_delays_days", [0, 3, 5, 7])

    if success:
        attempt.status = DunningAttempt.Status.SUCCEEDED
        attempt.attempted_at = now
        attempt.save(update_fields=["status", "attempted_at"])

        subscription = attempt.subscription
        subscription.status = Subscription.Status.ACTIVE
        subscription.save(update_fields=["status"])

        last_response = payment.metadata.get("last_response", {})
        PaymentService(organization=organization, actor=None).succeed(
            payment, nomba_reference=_extract_nomad_reference(last_response)
        )
        InvoiceService(organization=organization, actor=None).mark_paid(attempt.invoice)
        try:
            SettlementService(organization=organization, actor=None).settle(
                payment, subscription
            )
        except Exception:
            logger.exception("Settlement failed for dunning payment %s", payment.id)
        _queue_webhook_event(
            organization,
            "subscription.reactivated",
            {
                "subscription_id": str(subscription.id),
                "invoice_id": str(attempt.invoice_id),
            },
        )
        return

    # Failure path
    last_response = payment.metadata.get("last_response", {})
    PaymentService(organization=organization, actor=None).fail(
        payment,
        failure_code=str(last_response.get("code", "sub_unknown")),
        failure_message=str(last_response.get("description", "Charge attempt failed.")),
    )

    next_attempt_number = attempt.attempt_number + 1
    next_delay_days = _get_dunning_retry_delay(retry_delays_days, next_attempt_number)
    next_attempt_at = now + timedelta(days=next_delay_days)

    attempt.status = DunningAttempt.Status.FAILED
    attempt.attempted_at = now
    attempt.next_attempt_at = next_attempt_at
    attempt.save(update_fields=["status", "attempted_at", "next_attempt_at"])

    dunning_service = DunningService(organization=organization, actor=None)
    if next_attempt_number > len(retry_delays_days):
        dunning_service.mark_exhausted(attempt.subscription)
    else:
        dunning_service.schedule(
            invoice=attempt.invoice,
            subscription=attempt.subscription,
            attempt_number=next_attempt_number,
        )


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def renew_subscriptions(self):
    """
    Periodic beat task: renew subscriptions whose current period has ended.

    For each active subscription where current_period_end <= now() and
    cancel_at_period_end is False:
      - Generate a new invoice for the next period.
      - Attempt a charge via the configured payment method.
      - On success: advance period boundaries, mark invoice paid.
      - On failure: transition to past_due and create the first dunning attempt.
    """
    from .models import Subscription
    from .services import (
        DunningService,
        InvoiceService,
        PaymentService,
        SettlementService,
        _period_end,
        _subscription_billing_terms,
    )

    now = timezone.now()
    due_subscriptions = Subscription.objects.filter(
        status__in=(Subscription.Status.ACTIVE, Subscription.Status.TRIALING),
        current_period_end__lte=now,
        cancel_at_period_end=False,
    ).select_related("plan", "customer", "payment_method", "organization")

    processed = 0
    succeeded = 0
    failed = 0
    errors = 0

    for subscription in due_subscriptions:
        organization = subscription.organization
        try:
            with transaction.atomic():
                invoice_service = InvoiceService(organization=organization, actor=None)
                payment_service = PaymentService(organization=organization, actor=None)

                new_period_start = subscription.current_period_end
                amount, currency, interval, interval_count = (
                    _subscription_billing_terms(subscription)
                )
                new_period_end = _period_end(new_period_start, interval, interval_count)

                invoice = invoice_service.create(
                    subscription=subscription,
                    amount_due=amount,
                    due_date=now,
                    period_start=new_period_start,
                    period_end=new_period_end,
                )

                payment_method = subscription.payment_method
                if not payment_method:
                    raise ValueError("Subscription has no payment method.")

                payment = payment_service.create(
                    invoice=invoice,
                    payment_method=payment_method,
                    amount=invoice.amount_due,
                )

                response = _execute_charge(
                    organization=organization,
                    payment=payment,
                    payment_method=payment_method,
                )
                # Persist the raw response on the payment for debugging/auditing.
                payment.metadata["last_response"] = response
                payment.save(update_fields=["metadata"])

                if _is_nomad_success(response):
                    payment_service.succeed(
                        payment, nomba_reference=_extract_nomad_reference(response)
                    )
                    invoice_service.mark_paid(invoice)
                    try:
                        SettlementService(organization=organization, actor=None).settle(
                            payment, subscription
                        )
                    except Exception:
                        logger.exception(
                            "Settlement failed for renewal payment %s", payment.id
                        )
                    subscription.current_period_start = new_period_start
                    subscription.current_period_end = new_period_end
                    was_trialing = subscription.status == Subscription.Status.TRIALING
                    subscription.status = Subscription.Status.ACTIVE
                    subscription.save(
                        update_fields=[
                            "current_period_start",
                            "current_period_end",
                            "status",
                        ]
                    )
                    if was_trialing:
                        _queue_webhook_event(
                            organization,
                            "subscription.activated",
                            {
                                "subscription_id": str(subscription.id),
                                "invoice_id": str(invoice.id),
                            },
                        )
                    succeeded += 1
                else:
                    payment_service.fail(
                        payment,
                        failure_code=str(response.get("code", "sub_unknown")),
                        failure_message=str(
                            response.get("description", "Renewal charge failed.")
                        ),
                    )
                    subscription.status = Subscription.Status.PAST_DUE
                    subscription.save(update_fields=["status"])
                    DunningService(organization=organization, actor=None).schedule(
                        invoice=invoice,
                        subscription=subscription,
                        attempt_number=1,
                    )
                    failed += 1

                processed += 1
        except Exception as exc:
            errors += 1
            logger.exception(
                "Failed to renew subscription %s: %s", subscription.id, exc
            )

    return {
        "processed": processed,
        "succeeded": succeeded,
        "failed": failed,
        "errors": errors,
    }


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def execute_dunning(self):
    """
    Periodic beat task: execute pending dunning retry attempts.

    Picks up DunningAttempt records with status=PENDING and scheduled_at <= now(),
    attempts the charge, and either recovers the subscription or schedules the
    next retry / exhausts dunning.
    """
    from .models import DunningAttempt
    from .services import PaymentService

    now = timezone.now()
    pending_attempts = DunningAttempt.objects.filter(
        status=DunningAttempt.Status.PENDING,
        scheduled_at__lte=now,
    ).select_related(
        "invoice",
        "subscription",
        "subscription__plan",
        "subscription__payment_method",
        "organization",
    )

    processed = 0
    succeeded = 0
    failed = 0
    errors = 0

    for attempt in pending_attempts:
        organization = attempt.organization
        try:
            with transaction.atomic():
                subscription = attempt.subscription
                payment_method = subscription.payment_method

                if not payment_method:
                    raise ValueError("Subscription has no payment method for dunning.")

                payment = attempt.payment
                if not payment:
                    payment = PaymentService(
                        organization=organization, actor=None
                    ).create(
                        invoice=attempt.invoice,
                        payment_method=payment_method,
                        amount=attempt.invoice.amount_due,
                    )
                    attempt.payment = payment
                    attempt.save(update_fields=["payment"])

                response = _execute_charge(
                    organization=organization,
                    payment=payment,
                    payment_method=payment_method,
                )
                payment.metadata["last_response"] = response
                payment.save(update_fields=["metadata"])

                charge_succeeded = _is_nomad_success(response)
                _mark_dunning_outcome(
                    attempt=attempt,
                    success=charge_succeeded,
                    payment=payment,
                    organization=organization,
                )

                processed += 1
                if charge_succeeded:
                    succeeded += 1
                else:
                    failed += 1
        except Exception as exc:
            errors += 1
            logger.exception(
                "Failed to execute dunning attempt %s: %s", attempt.id, exc
            )

    return {
        "processed": processed,
        "succeeded": succeeded,
        "failed": failed,
        "errors": errors,
    }


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def dispatch_webhooks(self):
    """
    Periodic beat task: deliver queued webhook events.

    Picks up pending webhook events (and failed events due for retry), POSTs
    them to their endpoint_url with an HMAC-SHA256 signature, and updates status.
    """
    from .models import WebhookEvent

    now = timezone.now()

    # Fresh events that have never been attempted, plus failed events whose
    # next_retry_at has arrived. We iterate two querysets instead of using
    # .union() because .union() does not preserve select_related().
    fresh_events = WebhookEvent.objects.filter(
        status=WebhookEvent.Status.PENDING,
        next_retry_at__isnull=True,
    ).select_related("organization")
    retry_events = WebhookEvent.objects.filter(
        status=WebhookEvent.Status.FAILED,
        next_retry_at__lte=now,
    ).select_related("organization")

    delivered = 0
    retried = 0
    permanently_failed = 0
    errors = 0

    for event in itertools.chain(fresh_events, retry_events):
        organization = event.organization
        try:
            endpoint_secret = _resolve_endpoint_secret(event)
            payload = _build_webhook_payload(event)
            signature = _sign_payload(payload, endpoint_secret)
            headers = {
                "Content-Type": "application/json",
                "Sub-Signature": signature,
                "User-Agent": "Sub-Webhook/1.0",
            }

            response = requests.post(
                event.endpoint_url,
                json=payload,
                headers=headers,
                timeout=10,
            )

            event.attempt_count += 1
            event.last_attempted_at = now
            event.response_status_code = response.status_code

            if 200 <= response.status_code < 300:
                event.status = WebhookEvent.Status.DELIVERED
                event.delivered_at = now
                event.next_retry_at = None
                delivered += 1
            else:
                event.status = WebhookEvent.Status.FAILED
                if event.attempt_count >= 5:
                    event.next_retry_at = None
                    permanently_failed += 1
                else:
                    event.next_retry_at = _calculate_webhook_retry_at(
                        event.attempt_count
                    )
                    retried += 1

            event.signature = signature
            event.save(
                update_fields=[
                    "status",
                    "attempt_count",
                    "last_attempted_at",
                    "next_retry_at",
                    "delivered_at",
                    "response_status_code",
                    "signature",
                ]
            )
        except requests.RequestException as exc:
            errors += 1
            _record_webhook_failure(event, exc, now)
        except Exception as exc:
            errors += 1
            logger.exception("Failed to dispatch webhook event %s: %s", event.id, exc)
            _record_webhook_failure(event, exc, now)

    return {
        "delivered": delivered,
        "retried": retried,
        "permanently_failed": permanently_failed,
        "errors": errors,
    }


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def expire_incomplete_subscriptions(self):
    """
    Periodic beat task: expire subscriptions stuck in incomplete for > 23 hours.

    PRD 6.1: incomplete -> incomplete_expired after 23 hours.
    """
    from .models import Subscription

    cutoff = timezone.now() - timedelta(hours=23)
    expired_count = 0
    errors = 0

    incomplete_subscriptions = Subscription.objects.filter(
        status=Subscription.Status.INCOMPLETE,
        created_at__lte=cutoff,
    )

    for subscription in incomplete_subscriptions:
        try:
            subscription.status = Subscription.Status.INCOMPLETE_EXPIRED
            subscription.save(update_fields=["status"])
            expired_count += 1
        except Exception as exc:
            errors += 1
            logger.exception(
                "Failed to expire incomplete subscription %s: %s",
                subscription.id,
                exc,
            )

    return {"expired": expired_count, "errors": errors}


def _resolve_endpoint_secret(event) -> str:
    """Find the matching active WebhookEndpoint secret for an event."""
    from .models import WebhookEndpoint

    try:
        endpoint = WebhookEndpoint.objects.get(
            organization=event.organization,
            url=event.endpoint_url,
            is_active=True,
        )
        return endpoint.secret or event.organization.webhook_secret or ""
    except WebhookEndpoint.DoesNotExist:
        return event.organization.webhook_secret or ""


def _build_webhook_payload(event) -> dict:
    """Canonical webhook payload per PRD section 10.2."""
    return {
        "id": str(event.id),
        "object": "event",
        "type": event.event_type,
        "created": event.created_at.isoformat(),
        "organization": str(event.organization_id),
        "data": event.payload,
    }


def _sign_payload(payload: dict, secret: str) -> str:
    """
    Sign a webhook payload with HMAC-SHA256.

    Format: Sub-Signature: t=<timestamp>,v1=<hex>
    The signed string is "<timestamp>.<json_payload>".
    """
    timestamp = str(int(timezone.now().timestamp()))
    body = json.dumps(payload, separators=(",", ":"), sort_keys=True)
    signed_string = f"{timestamp}.{body}".encode("utf-8")
    digest = hmac.new(
        secret.encode("utf-8"),
        signed_string,
        hashlib.sha256,
    ).hexdigest()
    return f"t={timestamp},v1={digest}"


def _calculate_webhook_retry_at(attempt_count: int) -> timezone.datetime:
    """Exponential-ish backoff: 1m, 5m, 15m, 1h, 4h."""
    delays_minutes = [1, 5, 15, 60, 240]
    delay = delays_minutes[min(attempt_count, len(delays_minutes)) - 1]
    return timezone.now() + timedelta(minutes=delay)


def _record_webhook_failure(event, exc, now):
    """Record a delivery failure without raising out of the task."""
    from .models import WebhookEvent

    try:
        event.attempt_count += 1
        event.last_attempted_at = now
        event.status = WebhookEvent.Status.FAILED
        if event.attempt_count >= 5:
            event.next_retry_at = None
        else:
            event.next_retry_at = _calculate_webhook_retry_at(event.attempt_count)
        event.save(
            update_fields=[
                "status",
                "attempt_count",
                "last_attempted_at",
                "next_retry_at",
            ]
        )
    except Exception:
        logger.exception("Failed to record webhook failure for event %s", event.id)
