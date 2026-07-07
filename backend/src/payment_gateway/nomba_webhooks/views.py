from __future__ import annotations

import hashlib
import hmac
import json
import logging
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny

from src.common.serializers import EmptySerializer
from src.lib.django.views_mixin import ViewSetHelperMixin
from src.payment_gateway.subscription_engine.models import (
    Invoice,
    Payment,
    PaymentMethod,
    Subscription,
)
from src.payment_gateway.subscription_engine.services import (
    InvoiceService,
    PaymentService,
)

logger = logging.getLogger(__name__)


class NombaWebhookViewSet(ViewSetHelperMixin, viewsets.GenericViewSet):
    """Receive and process Nomba checkout webhooks.

    Authentication is performed via a shared secret header (`X-Nomba-Secret`)
    or IP allowlist. Nomba does not document a standard webhook signature at
    the time of writing, so we support a configurable secret as the primary
    defense and recommend IP filtering at the load balancer.
    """

    serializers = {
        "default": EmptySerializer,
    }
    permissions = {
        "default": [AllowAny],
    }
    http_method_names = ["post", "head"]

    @action(detail=False, methods=["post"], url_path="webhook")
    def webhook(self, request, *args, **kwargs):
        if not self._authorized(request):
            return JsonResponse({"error": "Unauthorized"}, status=401)

        try:
            payload = json.loads(request.body)
        except json.JSONDecodeError as exc:
            logger.warning("Nomba webhook received invalid JSON: %s", exc)
            return JsonResponse({"error": "Invalid JSON"}, status=400)

        event_type = payload.get("event_type")
        data = payload.get("data") or {}

        if event_type != "payment_success":
            # We only act on successful checkout payments.
            return JsonResponse({"status": "ignored"}, status=200)

        order_data = data.get("order") or {}
        order_reference = order_data.get("orderReference")
        if not order_reference:
            return JsonResponse({"error": "Missing orderReference"}, status=400)

        try:
            self._process_payment_success(order_reference, data)
        except Exception as exc:
            logger.exception("Failed to process Nomba webhook: %s", exc)
            return JsonResponse({"error": "Processing failed"}, status=500)

        return JsonResponse({"status": "ok"}, status=200)

    def _authorized(self, request) -> bool:
        configured_secret = getattr(settings, "NOMBA_WEBHOOK_SECRET", None)
        if configured_secret:
            header_secret = request.headers.get("X-Nomba-Secret")
            if hmac.compare_digest(configured_secret, header_secret or ""):
                return True

        allowed_ips = getattr(settings, "NOMBA_WEBHOOK_IPS", [])
        if allowed_ips:
            client_ip = self._client_ip(request)
            if client_ip and client_ip in allowed_ips:
                return True

        # In DEBUG mode without explicit config, accept the webhook to ease local dev.
        if (
            getattr(settings, "DEBUG", False)
            and not configured_secret
            and not allowed_ips
        ):
            return True

        return False

    @staticmethod
    def _client_ip(request) -> str | None:
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.META.get("REMOTE_ADDR")

    @transaction.atomic
    def _process_payment_success(self, order_reference: str, data: dict):
        subscription = Subscription.objects.select_for_update().get(
            checkout_reference=order_reference,
        )

        if subscription.status not in {
            Subscription.Status.INCOMPLETE,
            Subscription.Status.INCOMPLETE_EXPIRED,
            Subscription.Status.PAST_DUE,
            Subscription.Status.UNPAID,
        }:
            # Already active or canceled; idempotent no-op.
            return

        tokenized = data.get("tokenizedCardData") or {}
        transaction_data = data.get("transaction") or {}
        payment_method = self._get_or_create_payment_method(subscription, tokenized)

        # Resolve the invoice created at subscription start.
        invoice = (
            subscription.invoices.filter(status=Invoice.Status.OPEN)
            .order_by("-created_at")
            .first()
        )

        if invoice is None:
            # No open invoice; just activate and attach payment method.
            subscription.payment_method = payment_method
            subscription.status = Subscription.Status.ACTIVE
            subscription.checkout_url = ""
            subscription.checkout_reference = ""
            subscription.save(
                update_fields=[
                    "payment_method",
                    "status",
                    "checkout_url",
                    "checkout_reference",
                ]
            )
            return

        payment_service = PaymentService(
            organization=subscription.organization, actor=None
        )
        payment = payment_service.create(
            invoice=invoice,
            payment_method=payment_method,
            amount=invoice.amount_due,
        )
        nomba_reference = transaction_data.get("transactionId", "")
        payment_service.succeed(payment, nomba_reference=nomba_reference)

        invoice_service = InvoiceService(
            organization=subscription.organization, actor=None
        )
        invoice_service.mark_paid(invoice)

        subscription.payment_method = payment_method
        subscription.status = Subscription.Status.ACTIVE
        subscription.checkout_url = ""
        subscription.checkout_reference = ""
        subscription.save(
            update_fields=[
                "payment_method",
                "status",
                "checkout_url",
                "checkout_reference",
            ]
        )

    def _get_or_create_payment_method(
        self, subscription: Subscription, tokenized: dict
    ) -> PaymentMethod:
        token_key = tokenized.get("tokenKey")
        if not token_key:
            raise ValueError("Missing tokenKey in webhook payload.")

        existing = PaymentMethod.objects.filter(
            organization=subscription.organization,
            customer=subscription.customer,
            nomba_token=token_key,
        ).first()
        if existing:
            return existing

        return PaymentMethod.objects.create(
            organization=subscription.organization,
            customer=subscription.customer,
            type=PaymentMethod.MethodType.CARD,
            nomba_token=token_key,
            last4=tokenized.get("cardPan", "")[-4:] if tokenized.get("cardPan") else "",
            expiry_month=tokenized.get("tokenExpiryMonth", ""),
            expiry_year=tokenized.get("tokenExpiryYear", ""),
            is_default=True,
            metadata={
                "card_type": tokenized.get("cardType", ""),
                "issuer": tokenized.get("cardIssuer", ""),
            },
        )
