from __future__ import annotations

from calendar import monthrange
from datetime import timedelta

from django.db import models, transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .integrations.charges import ChargesIntegration
from .integrations.checkout import CheckoutIntegration
from .integrations.mandates import MandatesIntegration
from .models import (
    AuditLog,
    Coupon,
    Customer,
    DunningAttempt,
    Entitlement,
    Invoice,
    Payment,
    PaymentMethod,
    Plan,
    SettlementBank,
    Subscription,
    WebhookEndpoint,
    WebhookEvent,
)


def _add_months(dt, months: int):
    year = dt.year + (dt.month - 1 + months) // 12
    month = (dt.month - 1 + months) % 12 + 1
    day = min(dt.day, monthrange(year, month)[1])
    return dt.replace(year=year, month=month, day=day)


def _period_end(start, interval: str, interval_count: int):
    if interval == Plan.Interval.WEEKLY:
        return start + timedelta(days=7 * interval_count)
    if interval == Plan.Interval.MONTHLY:
        return _add_months(start, interval_count)
    if interval == Plan.Interval.ANNUAL:
        return _add_months(start, 12 * interval_count)
    return start + timedelta(days=interval_count)


def _subscription_billing_terms(
    subscription: Subscription,
) -> tuple[int, str, str, int]:
    """Return (amount, currency, interval, interval_count) for a subscription.

    Uses plan values when present, otherwise the direct subscription fields.
    """
    if subscription.plan_id:
        plan = subscription.plan
        return plan.amount, plan.currency, plan.interval, plan.interval_count
    if (
        subscription.amount is None
        or subscription.interval is None
        or subscription.interval_count is None
    ):
        raise ValidationError(
            "Subscription has no plan and is missing amount/interval fields."
        )
    return (
        subscription.amount,
        subscription.currency,
        subscription.interval,
        subscription.interval_count,
    )


class BaseService:
    def __init__(self, *, organization, actor=None):
        self.organization = organization
        self.actor = actor

    def _audit(
        self,
        *,
        event_type: str,
        entity,
        payload: dict | None = None,
        ip_address: str | None = None,
    ):
        return AuditLog.objects.create(
            organization=self.organization,
            actor=self.actor,
            event_type=event_type,
            entity_type=entity.__class__.__name__,
            entity_id=entity.pk,
            payload=payload or {},
            ip_address=ip_address,
        )

    def _webhook(self, *, event_type: str, payload: dict, endpoint_url: str):
        return WebhookEvent.objects.create(
            organization=self.organization,
            event_type=event_type,
            payload=payload,
            endpoint_url=endpoint_url,
            signature="",
        )

    def _emit_webhooks(self, *, event_type: str, payload: dict):
        for endpoint in WebhookEndpoint.objects.filter(
            organization=self.organization, is_active=True
        ):
            self._webhook(
                event_type=event_type, payload=payload, endpoint_url=endpoint.url
            )


class CustomerService(BaseService):
    @transaction.atomic
    def create(
        self,
        *,
        external_id: str,
        email: str,
        name: str,
        metadata: dict | None = None,
        ip_address: str | None = None,
    ):
        customer = Customer.objects.create(
            organization=self.organization,
            external_id=external_id,
            email=email,
            name=name,
            metadata=metadata or {},
        )
        self._audit(
            event_type="customer.created",
            entity=customer,
            payload={"customer_id": str(customer.id)},
            ip_address=ip_address,
        )
        self._emit_webhooks(
            event_type="customer.created", payload={"customer_id": str(customer.id)}
        )
        return customer

    @transaction.atomic
    def update(self, customer: Customer, **changes):
        for field in ("external_id", "email", "name", "metadata"):
            if field in changes:
                setattr(customer, field, changes[field])
        customer.save()
        self._audit(event_type="customer.updated", entity=customer, payload=changes)
        self._emit_webhooks(
            event_type="customer.updated",
            payload={"customer_id": str(customer.id), "changes": changes},
        )
        return customer

    @transaction.atomic
    def delete(self, customer: Customer):
        customer.delete()
        self._audit(
            event_type="customer.deleted",
            entity=customer,
            payload={"deleted_at": timezone.now().isoformat()},
        )
        self._emit_webhooks(
            event_type="customer.deleted", payload={"customer_id": str(customer.id)}
        )
        return customer


class PlanService(BaseService):
    @transaction.atomic
    def create(
        self,
        *,
        name: str,
        amount: int,
        currency: str = "NGN",
        interval: str,
        interval_count: int = 1,
        trial_period_days: int = 0,
        is_active: bool = True,
        settlement_bank: SettlementBank | None = None,
        metadata: dict | None = None,
    ):
        plan = Plan.objects.create(
            organization=self.organization,
            name=name,
            amount=amount,
            currency=currency,
            interval=interval,
            interval_count=interval_count,
            trial_period_days=trial_period_days,
            is_active=is_active,
            settlement_bank=settlement_bank,
            metadata=metadata or {},
        )
        self._audit(
            event_type="plan.created", entity=plan, payload={"plan_id": str(plan.id)}
        )
        self._emit_webhooks(
            event_type="plan.created", payload={"plan_id": str(plan.id)}
        )
        return plan

    @transaction.atomic
    def update(self, plan: Plan, **changes):
        for field in (
            "name",
            "amount",
            "currency",
            "interval",
            "interval_count",
            "trial_period_days",
            "settlement_bank",
            "metadata",
            "is_active",
        ):
            if field in changes:
                setattr(plan, field, changes[field])
        plan.save()
        self._audit(event_type="plan.updated", entity=plan, payload=changes)
        self._emit_webhooks(
            event_type="plan.updated",
            payload={"plan_id": str(plan.id), "changes": changes},
        )
        return plan

    @transaction.atomic
    def deactivate(self, plan: Plan):
        plan.is_active = False
        plan.delete()
        self._audit(event_type="plan.deleted", entity=plan)
        self._emit_webhooks(
            event_type="plan.deleted", payload={"plan_id": str(plan.id)}
        )
        return plan

    def delete(self, plan: Plan):
        return self.deactivate(plan)


class SettlementBankService(BaseService):
    @transaction.atomic
    def create(
        self,
        *,
        name: str,
        bank_code: str,
        account_number: str,
        account_name: str,
        is_default: bool = False,
        metadata: dict | None = None,
    ):
        bank = SettlementBank.objects.create(
            organization=self.organization,
            name=name,
            bank_code=bank_code,
            account_number=account_number,
            account_name=account_name,
            is_default=is_default,
            metadata=metadata or {},
        )
        if is_default:
            self._clear_other_defaults(bank)
        self._audit(event_type="settlement_bank.created", entity=bank)
        self._emit_webhooks(
            event_type="settlement_bank.created",
            payload={"settlement_bank_id": str(bank.id)},
        )
        return bank

    @transaction.atomic
    def update(self, bank: SettlementBank, **changes):
        for field in (
            "name",
            "bank_code",
            "account_number",
            "account_name",
            "metadata",
            "is_default",
        ):
            if field in changes:
                setattr(bank, field, changes[field])
        bank.save()
        if changes.get("is_default"):
            self._clear_other_defaults(bank)
        self._audit(event_type="settlement_bank.updated", entity=bank, payload=changes)
        self._emit_webhooks(
            event_type="settlement_bank.updated",
            payload={"settlement_bank_id": str(bank.id)},
        )
        return bank

    @transaction.atomic
    def delete(self, bank: SettlementBank):
        bank.delete()
        self._audit(event_type="settlement_bank.deleted", entity=bank)
        self._emit_webhooks(
            event_type="settlement_bank.deleted",
            payload={"settlement_bank_id": str(bank.id)},
        )
        return bank

    def _clear_other_defaults(self, bank: SettlementBank):
        SettlementBank.objects.filter(
            organization=self.organization, is_default=True
        ).exclude(pk=bank.pk).update(is_default=False)


class SettlementService(BaseService):
    """Resolve the settlement destination for a subscription and disburse funds."""

    def resolve_bank(self, subscription: Subscription) -> dict:
        """Return settlement bank details following the resolution chain.

        Priority:
          1. Subscription.settlement_bank (inline dict or id reference)
          2. Plan.settlement_bank (foreign key)
          3. Organization's oldest active SettlementBank
        """
        if subscription.settlement_bank:
            bank = subscription.settlement_bank
            if isinstance(bank, dict) and bank.get("settlement_bank_id"):
                bank = self._get_bank_by_id(bank["settlement_bank_id"])
                if bank:
                    return self._bank_dict(bank)
            if isinstance(bank, dict) and bank.get("bank_code"):
                return bank

        if subscription.plan_id and subscription.plan.settlement_bank_id:
            return self._bank_dict(subscription.plan.settlement_bank)

        oldest = (
            SettlementBank.objects.filter(
                organization=self.organization, deleted_at__isnull=True
            )
            .order_by("created_at")
            .first()
        )
        if oldest:
            return self._bank_dict(oldest)

        raise ValidationError("No settlement bank configured for this subscription.")

    def settle(self, payment: Payment, subscription: Subscription) -> dict:
        """Transfer a successful payment to the subscription's settlement bank."""
        bank = self.resolve_bank(subscription)
        payload = {
            "amount": payment.amount / 100,  # kobo -> naira
            "accountNumber": bank["account_number"],
            "accountName": bank.get("account_name", ""),
            "bankCode": bank["bank_code"],
            "merchantTxRef": str(payment.id),
            "senderName": self.organization.name,
            "narration": f"Settlement for subscription {subscription.id}",
        }
        return ChargesIntegration(self.organization).transfer_to_bank(payload)

    @staticmethod
    def _bank_dict(bank: SettlementBank) -> dict:
        return {
            "bank_code": bank.bank_code,
            "account_number": bank.account_number,
            "account_name": bank.account_name,
        }

    def _get_bank_by_id(self, bank_id: str) -> SettlementBank | None:
        try:
            return SettlementBank.objects.get(
                pk=bank_id, organization=self.organization, deleted_at__isnull=True
            )
        except SettlementBank.DoesNotExist:
            return None


class ProrationService(BaseService):
    """Calculate proration amounts for mid-cycle plan changes."""

    class Mode(models.TextChoices):
        IMMEDIATE = "immediate", "Immediate"
        NEXT_CYCLE = "next_cycle", "Next Cycle"
        NONE = "none", "None"

    def calculate(
        self,
        *,
        subscription: Subscription,
        new_plan: Plan,
        change_date=None,
    ) -> dict:
        """
        Return proration details per PRD section 8.1.

        Formula:
            days_remaining = (period_end - change_date).days
            days_in_period = (period_end - period_start).days
            credit = current_plan.amount * (days_remaining / days_in_period)
            charge = new_plan.amount * (days_remaining / days_in_period)
            proration_amount = charge - credit

        Amounts are returned in kobo (smallest currency unit) as integers.
        """
        if change_date is None:
            change_date = timezone.now()

        period_start = subscription.current_period_start
        period_end = subscription.current_period_end
        days_in_period = (period_end - period_start).days
        days_remaining = (period_end - change_date).days

        if days_remaining < 0:
            days_remaining = 0

        if days_in_period <= 0:
            return {
                "proration_amount": 0,
                "days_in_period": days_in_period,
                "days_remaining": days_remaining,
                "credit": 0,
                "charge": 0,
            }

        old_amount, _, _, _ = _subscription_billing_terms(subscription)
        ratio = days_remaining / days_in_period
        credit = int(round(old_amount * ratio))
        charge = int(round(new_plan.amount * ratio))
        proration_amount = charge - credit

        return {
            "proration_amount": proration_amount,
            "days_in_period": days_in_period,
            "days_remaining": days_remaining,
            "credit": credit,
            "charge": charge,
        }


class PaymentMethodService(BaseService):
    @transaction.atomic
    def attach(
        self,
        *,
        customer: Customer,
        type: str,
        nomba_token: str,
        last4: str = "",
        expiry_month: str = "",
        expiry_year: str = "",
        is_default: bool = False,
        is_active: bool = True,
        metadata: dict | None = None,
    ):
        if customer.organization_id != self.organization.id:
            raise ValidationError("Customer does not belong to this organization.")
        method = PaymentMethod.objects.create(
            organization=self.organization,
            customer=customer,
            type=type,
            nomba_token=nomba_token,
            last4=last4,
            expiry_month=expiry_month,
            expiry_year=expiry_year,
            is_default=is_default,
            is_active=is_active,
            metadata=metadata or {},
        )
        if is_default:
            self.set_default(method)
        self._audit(
            event_type="payment_method.created",
            entity=method,
            payload={"payment_method_id": str(method.id)},
        )
        self._emit_webhooks(
            event_type="payment_method.created",
            payload={"payment_method_id": str(method.id)},
        )
        return method

    @transaction.atomic
    def set_default(self, payment_method: PaymentMethod):
        PaymentMethod.objects.filter(
            customer=payment_method.customer, organization=self.organization
        ).exclude(pk=payment_method.pk).update(is_default=False)
        payment_method.is_default = True
        payment_method.save(update_fields=["is_default"])
        self._audit(event_type="payment_method.default_set", entity=payment_method)
        self._emit_webhooks(
            event_type="payment_method.default_set",
            payload={"payment_method_id": str(payment_method.id)},
        )
        return payment_method

    @transaction.atomic
    def detach(self, payment_method: PaymentMethod):
        payment_method.is_active = False
        payment_method.is_default = False
        payment_method.save(update_fields=["is_active", "is_default"])
        self._audit(event_type="payment_method.deleted", entity=payment_method)
        self._emit_webhooks(
            event_type="payment_method.deleted",
            payload={"payment_method_id": str(payment_method.id)},
        )
        return payment_method


class SubscriptionService(BaseService):
    @transaction.atomic
    def create(
        self,
        *,
        customer: Customer,
        plan: Plan | None = None,
        amount: int | None = None,
        currency: str = "NGN",
        interval: str | None = None,
        interval_count: int | None = None,
        settlement_bank: dict | None = None,
        idempotency_key: str = "",
        cancel_at_period_end: bool = False,
        metadata: dict | None = None,
    ):
        if customer.organization_id != self.organization.id:
            raise ValidationError("Customer must belong to this organization.")

        # Resolve billing terms: plan takes precedence, otherwise require direct fields.
        if plan is not None:
            if plan.organization_id != self.organization.id:
                raise ValidationError("Plan must belong to this organization.")
            resolved_amount = plan.amount
            resolved_currency = plan.currency
            resolved_interval = plan.interval
            resolved_interval_count = plan.interval_count
            trial_period_days = plan.trial_period_days
        else:
            if amount is None or interval is None or interval_count is None:
                raise ValidationError(
                    "amount, interval, and interval_count are required when plan is omitted."
                )
            if interval not in Plan.Interval.values:
                raise ValidationError("Invalid subscription interval.")
            resolved_amount = amount
            resolved_currency = currency
            resolved_interval = interval
            resolved_interval_count = interval_count
            trial_period_days = 0

        now = timezone.now()
        status = (
            Subscription.Status.TRIALING
            if trial_period_days
            else Subscription.Status.INCOMPLETE
        )
        trial_start = now if trial_period_days else None
        trial_end = (
            now + timedelta(days=trial_period_days) if trial_period_days else None
        )
        current_period_start = now
        current_period_end = _period_end(
            now, resolved_interval, resolved_interval_count
        )

        subscription = Subscription.objects.create(
            organization=self.organization,
            customer=customer,
            plan=plan,
            amount=resolved_amount if plan is None else None,
            currency=resolved_currency,
            interval=resolved_interval if plan is None else None,
            interval_count=resolved_interval_count if plan is None else None,
            status=status,
            current_period_start=current_period_start,
            current_period_end=current_period_end,
            trial_start=trial_start,
            trial_end=trial_end,
            settlement_bank=settlement_bank,
            idempotency_key=idempotency_key,
            cancel_at_period_end=cancel_at_period_end,
            metadata=metadata or {},
        )
        self._audit(
            event_type="subscription.created",
            entity=subscription,
            payload={"subscription_id": str(subscription.id)},
        )
        self._emit_webhooks(
            event_type="subscription.created",
            payload={
                "subscription_id": str(subscription.id),
                "status": subscription.status,
            },
        )
        if status == Subscription.Status.TRIALING:
            self._emit_webhooks(
                event_type="subscription.trialing",
                payload={"subscription_id": str(subscription.id)},
            )

        if status != Subscription.Status.TRIALING:
            # Create the first invoice and a Nomba checkout order for authorization.
            invoice = InvoiceService(
                organization=self.organization, actor=self.actor
            ).create(
                subscription=subscription,
                amount_due=resolved_amount,
                due_date=now,
                period_start=current_period_start,
                period_end=current_period_end,
                idempotency_key=idempotency_key,
                metadata=metadata or {},
            )
            checkout = self._create_checkout_order(subscription, invoice)
            subscription.checkout_url = checkout["checkout_url"]
            subscription.checkout_reference = checkout["checkout_reference"]
            subscription.save(update_fields=["checkout_url", "checkout_reference"])

        return subscription

    def _create_checkout_order(
        self, subscription: Subscription, invoice: Invoice
    ) -> dict:
        """Create a Nomba checkout order for the subscription's first invoice."""
        from django.conf import settings

        callback_url = getattr(settings, "CHECKOUT_SUCCESS_URL", None)
        order_reference = str(subscription.id)
        amount = str(invoice.amount_due / 100)  # kobo -> naira string
        payload = {
            "order": {
                "orderReference": order_reference,
                "customerEmail": subscription.customer.email,
                "customerId": subscription.customer.external_id,
                "amount": amount,
                "currency": subscription.currency,
                "callbackUrl": callback_url or "",
            },
            "tokenizeCard": True,
        }
        response = CheckoutIntegration(self.organization).create_checkout_order(payload)
        data = response.get("data") or {}
        checkout_url = data.get("checkoutLink")
        checkout_reference = data.get("orderReference")
        if not checkout_url or not checkout_reference:
            raise ValidationError(
                "Nomba did not return a checkout link or order reference."
            )
        return {
            "checkout_url": checkout_url,
            "checkout_reference": checkout_reference,
        }

    def _settle_payment(self, payment: Payment, subscription: Subscription) -> None:
        """Disburse a successful payment to the subscription's settlement bank."""
        try:
            SettlementService(organization=self.organization, actor=self.actor).settle(
                payment, subscription
            )
        except Exception:
            # Settlement failures must not roll back the payment; surface via audit.
            self._audit(
                event_type="settlement.failed",
                entity=payment,
                payload={"subscription_id": str(subscription.id)},
            )

    @transaction.atomic
    def cancel(self, subscription: Subscription, *, at_period_end: bool = False):
        if subscription.status not in {
            Subscription.Status.TRIALING,
            Subscription.Status.ACTIVE,
            Subscription.Status.PAST_DUE,
            Subscription.Status.UNPAID,
            Subscription.Status.INCOMPLETE,
        }:
            raise ValidationError(
                f"Subscription cannot be canceled from current state: {subscription.status}."
            )
        subscription.cancel_at_period_end = at_period_end
        subscription.canceled_at = timezone.now()
        subscription.status = Subscription.Status.CANCELED
        subscription.save(
            update_fields=["cancel_at_period_end", "canceled_at", "status"]
        )
        self._audit(
            event_type="subscription.canceled",
            entity=subscription,
            payload={"at_period_end": at_period_end},
        )
        self._emit_webhooks(
            event_type="subscription.canceled",
            payload={
                "subscription_id": str(subscription.id),
                "at_period_end": at_period_end,
            },
        )
        return subscription

    @transaction.atomic
    def reactivate(
        self, subscription: Subscription, *, payment_method: PaymentMethod | None = None
    ):
        if subscription.status not in {
            Subscription.Status.UNPAID,
            Subscription.Status.PAST_DUE,
            Subscription.Status.CANCELED,
            Subscription.Status.INCOMPLETE_EXPIRED,
        }:
            raise ValidationError(
                "Subscription cannot be reactivated from current state."
            )

        if payment_method:
            subscription.payment_method = payment_method

        if subscription.payment_method is None:
            invoice = subscription.invoices.filter(
                status=Invoice.Status.OPEN
            ).order_by("-created_at").first()
            if invoice is None:
                invoice = InvoiceService(
                    organization=self.organization, actor=self.actor
                ).create(
                    subscription=subscription,
                    amount_due=_subscription_billing_terms(subscription)[0],
                    due_date=timezone.now(),
                    period_start=subscription.current_period_start,
                    period_end=subscription.current_period_end,
                )
            checkout = self._create_checkout_order(subscription, invoice)
            subscription.checkout_url = checkout["checkout_url"]
            subscription.checkout_reference = checkout["checkout_reference"]
            subscription.status = Subscription.Status.INCOMPLETE
            subscription.cancel_at_period_end = False
            subscription.canceled_at = None
            subscription.save(
                update_fields=[
                    "status",
                    "cancel_at_period_end",
                    "canceled_at",
                    "checkout_url",
                    "checkout_reference",
                ]
            )
            self._audit(event_type="subscription.reactivation_checkout_created", entity=subscription)
            self._emit_webhooks(
                event_type="subscription.reactivation_checkout_created",
                payload={"subscription_id": str(subscription.id)},
            )
            return subscription

        subscription.status = Subscription.Status.ACTIVE
        subscription.cancel_at_period_end = False
        subscription.canceled_at = None
        subscription.save(
            update_fields=[
                "payment_method",
                "status",
                "cancel_at_period_end",
                "canceled_at",
            ]
        )
        self._audit(event_type="subscription.reactivated", entity=subscription)
        self._emit_webhooks(
            event_type="subscription.reactivated",
            payload={"subscription_id": str(subscription.id)},
        )
        return subscription

    def _attempt_charge_for_invoice(self, invoice: Invoice, subscription: Subscription):
        """Best-effort synchronous charge for a newly created invoice."""
        payment_method = subscription.payment_method
        if (
            not payment_method
            or payment_method.type != PaymentMethod.MethodType.MANDATE
        ):
            return None

        mandate_id = payment_method.metadata.get("mandate_id")
        if not mandate_id:
            return None

        payment_service = PaymentService(
            organization=self.organization, actor=self.actor
        )
        payment = payment_service.create(
            invoice=invoice,
            payment_method=payment_method,
            amount=invoice.amount_due,
        )
        result = payment_service.debit_mandate(payment=payment, mandate_id=mandate_id)
        if str(result.get("code")) == "00":
            payment_service.succeed(
                payment, nomba_reference=result.get("data", {}).get("mandateId", "")
            )
            InvoiceService(organization=self.organization, actor=self.actor).mark_paid(
                invoice
            )
            self._settle_payment(payment, invoice.subscription)
            return payment
        else:
            payment_service.fail(
                payment,
                failure_code=str(result.get("code", "")),
                failure_message=str(result.get("description", "")),
            )
            return payment

    @transaction.atomic
    def change_plan(
        self,
        subscription: Subscription,
        *,
        plan: Plan,
        proration_mode: str = ProrationService.Mode.IMMEDIATE,
        proration_amount: int | None = None,
    ):
        if subscription.status not in {
            Subscription.Status.ACTIVE,
            Subscription.Status.TRIALING,
            Subscription.Status.PAST_DUE,
            Subscription.Status.UNPAID,
        }:
            raise ValidationError(
                f"Subscription cannot change plan from current state: {subscription.status}."
            )

        if plan.organization_id != self.organization.id:
            raise ValidationError("Plan must belong to this organization.")

        proration_service = ProrationService(
            organization=self.organization, actor=self.actor
        )
        proration = proration_service.calculate(
            subscription=subscription, new_plan=plan
        )
        calculated_amount = proration["proration_amount"]
        applied_proration_amount = (
            calculated_amount if proration_amount is None else proration_amount
        )

        old_plan = subscription.plan
        subscription.plan = plan
        subscription.current_period_end = _period_end(
            subscription.current_period_start, plan.interval, plan.interval_count
        )

        if (
            proration_mode == ProrationService.Mode.IMMEDIATE
            and applied_proration_amount != 0
        ):
            if applied_proration_amount > 0:
                invoice = InvoiceService(
                    organization=self.organization, actor=self.actor
                ).create(
                    subscription=subscription,
                    amount_due=applied_proration_amount,
                    due_date=timezone.now(),
                    period_start=subscription.current_period_start,
                    period_end=subscription.current_period_end,
                    proration_amount=applied_proration_amount,
                )
                self._attempt_charge_for_invoice(invoice, subscription)
            else:
                subscription.metadata.setdefault("proration_credit", 0)
                subscription.metadata["proration_credit"] += abs(
                    applied_proration_amount
                )

        elif proration_mode == ProrationService.Mode.NEXT_CYCLE:
            subscription.metadata.setdefault("pending_proration", 0)
            subscription.metadata["pending_proration"] += applied_proration_amount

        subscription.save(update_fields=["plan", "current_period_end", "metadata"])
        self._audit(
            event_type="subscription.plan_changed",
            entity=subscription,
            payload={
                "from_plan": str(old_plan.id),
                "to_plan": str(plan.id),
                "proration_amount": applied_proration_amount,
                "proration_mode": proration_mode,
                **proration,
            },
        )
        self._emit_webhooks(
            event_type="subscription.plan_changed",
            payload={
                "subscription_id": str(subscription.id),
                "from_plan": str(old_plan.id),
                "to_plan": str(plan.id),
                "proration_amount": applied_proration_amount,
                "proration_mode": proration_mode,
            },
        )
        return subscription

    @transaction.atomic
    def update(self, subscription: Subscription, **changes):
        if "customer" in changes and changes["customer"] != subscription.customer:
            raise ValidationError("Subscription customer cannot be changed.")
        if "plan" in changes:
            subscription = self.change_plan(
                subscription,
                plan=changes["plan"],
                proration_amount=int(changes.get("proration_amount", 0)),
            )
        for field in ("payment_method", "metadata", "cancel_at_period_end"):
            if field in changes:
                setattr(subscription, field, changes[field])
        subscription.save(
            update_fields=["payment_method", "metadata", "cancel_at_period_end"]
        )
        self._audit(
            event_type="subscription.updated", entity=subscription, payload=changes
        )
        self._emit_webhooks(
            event_type="subscription.updated",
            payload={"subscription_id": str(subscription.id), "changes": changes},
        )
        return subscription


class InvoiceService(BaseService):
    @transaction.atomic
    def create(
        self,
        *,
        subscription: Subscription,
        amount_due: int,
        due_date=None,
        period_start=None,
        period_end=None,
        proration_amount: int = 0,
        idempotency_key: str = "",
        metadata: dict | None = None,
    ):
        invoice = Invoice.objects.create(
            organization=self.organization,
            subscription=subscription,
            customer=subscription.customer,
            amount_due=amount_due,
            due_date=due_date or timezone.now(),
            period_start=period_start or subscription.current_period_start,
            period_end=period_end or subscription.current_period_end,
            proration_amount=proration_amount,
            idempotency_key=idempotency_key,
            metadata=metadata or {},
            status=Invoice.Status.OPEN,
        )
        self._audit(
            event_type="invoice.created",
            entity=invoice,
            payload={"invoice_id": str(invoice.id), "amount_due": amount_due},
        )
        self._emit_webhooks(
            event_type="invoice.created",
            payload={"invoice_id": str(invoice.id), "amount_due": amount_due},
        )
        return invoice

    @transaction.atomic
    def mark_paid(self, invoice: Invoice, *, paid_amount: int | None = None):
        invoice.amount_paid = (
            paid_amount if paid_amount is not None else invoice.amount_due
        )
        invoice.status = Invoice.Status.PAID
        invoice.paid_at = timezone.now()
        invoice.save(update_fields=["amount_paid", "status", "paid_at"])
        self._audit(
            event_type="invoice.paid",
            entity=invoice,
            payload={"amount_paid": invoice.amount_paid},
        )
        self._emit_webhooks(
            event_type="invoice.paid",
            payload={"invoice_id": str(invoice.id), "amount_paid": invoice.amount_paid},
        )
        return invoice

    @transaction.atomic
    def void(self, invoice: Invoice):
        invoice.status = Invoice.Status.VOID
        invoice.save(update_fields=["status"])
        self._audit(event_type="invoice.voided", entity=invoice)
        self._emit_webhooks(
            event_type="invoice.voided", payload={"invoice_id": str(invoice.id)}
        )
        return invoice


class PaymentService(BaseService):
    @transaction.atomic
    def create(
        self,
        *,
        invoice: Invoice,
        payment_method: PaymentMethod,
        amount: int,
        idempotency_key: str = "",
        metadata: dict | None = None,
    ):
        payment = Payment.objects.create(
            organization=self.organization,
            invoice=invoice,
            payment_method=payment_method,
            amount=amount,
            idempotency_key=idempotency_key,
            metadata=metadata or {},
        )
        self._audit(
            event_type="payment.created",
            entity=payment,
            payload={"payment_id": str(payment.id)},
        )
        self._emit_webhooks(
            event_type="payment.created",
            payload={"payment_id": str(payment.id), "invoice_id": str(invoice.id)},
        )
        return payment

    @transaction.atomic
    def succeed(self, payment: Payment, *, nomba_reference: str = ""):
        payment.status = Payment.Status.SUCCEEDED
        payment.nomba_reference = nomba_reference
        payment.paid_at = timezone.now()
        payment.save(update_fields=["status", "nomba_reference", "paid_at"])
        self._audit(
            event_type="payment.succeeded",
            entity=payment,
            payload={"nomba_reference": nomba_reference},
        )
        self._emit_webhooks(
            event_type="payment.succeeded",
            payload={"payment_id": str(payment.id), "nomba_reference": nomba_reference},
        )
        return payment

    @transaction.atomic
    def fail(
        self, payment: Payment, *, failure_code: str = "", failure_message: str = ""
    ):
        payment.status = Payment.Status.FAILED
        payment.failure_code = failure_code
        payment.failure_message = failure_message
        payment.save(update_fields=["status", "failure_code", "failure_message"])
        self._audit(
            event_type="payment.failed",
            entity=payment,
            payload={"failure_code": failure_code, "failure_message": failure_message},
        )
        self._emit_webhooks(
            event_type="payment.failed",
            payload={
                "payment_id": str(payment.id),
                "failure_code": failure_code,
                "failure_message": failure_message,
            },
        )
        return payment

    @transaction.atomic
    def debit_mandate(self, *, payment: Payment, mandate_id: str):
        adapter = MandatesIntegration(self.organization)
        response = adapter.debit_mandate(
            {"mandateId": mandate_id, "amount": f"{payment.amount / 100:.2f}"}
        )
        return response


class DunningService(BaseService):
    DEFAULT_SCHEDULE_DAYS = (0, 3, 5, 7)

    @transaction.atomic
    def schedule(
        self, *, invoice: Invoice, subscription: Subscription, attempt_number: int = 1
    ):
        scheduled_at = timezone.now() + timedelta(
            days=self.DEFAULT_SCHEDULE_DAYS[
                min(attempt_number - 1, len(self.DEFAULT_SCHEDULE_DAYS) - 1)
            ]
        )
        attempt = DunningAttempt.objects.create(
            organization=self.organization,
            invoice=invoice,
            subscription=subscription,
            attempt_number=attempt_number,
            scheduled_at=scheduled_at,
            status=DunningAttempt.Status.PENDING,
        )
        self._audit(
            event_type="dunning.attempt_scheduled",
            entity=attempt,
            payload={"attempt_number": attempt_number},
        )
        self._emit_webhooks(
            event_type="dunning.attempt_scheduled",
            payload={
                "dunning_attempt_id": str(attempt.id),
                "attempt_number": attempt_number,
            },
        )
        return attempt

    @transaction.atomic
    def mark_failed(self, attempt: DunningAttempt, *, next_attempt_at=None):
        attempt.status = DunningAttempt.Status.FAILED
        attempt.attempted_at = timezone.now()
        attempt.next_attempt_at = next_attempt_at
        attempt.save(update_fields=["status", "attempted_at", "next_attempt_at"])
        self._audit(
            event_type="dunning.attempt_failed",
            entity=attempt,
            payload={
                "next_attempt_at": next_attempt_at.isoformat()
                if next_attempt_at
                else None
            },
        )
        self._emit_webhooks(
            event_type="dunning.attempt_failed",
            payload={"dunning_attempt_id": str(attempt.id)},
        )
        return attempt

    @transaction.atomic
    def mark_exhausted(self, subscription: Subscription):
        subscription.status = Subscription.Status.UNPAID
        subscription.save(update_fields=["status"])
        self._audit(event_type="dunning.exhausted", entity=subscription)
        self._emit_webhooks(
            event_type="dunning.exhausted",
            payload={"subscription_id": str(subscription.id)},
        )
        return subscription


class EntitlementService(BaseService):
    @transaction.atomic
    def grant(
        self,
        *,
        customer: Customer,
        subscription: Subscription,
        feature_key: str,
        valid_until=None,
    ):
        entitlement = Entitlement.objects.create(
            organization=self.organization,
            customer=customer,
            subscription=subscription,
            feature_key=feature_key,
            valid_until=valid_until,
        )
        self._audit(
            event_type="entitlement.granted",
            entity=entitlement,
            payload={"feature_key": feature_key},
        )
        return entitlement

    @transaction.atomic
    def revoke(self, entitlement: Entitlement):
        entitlement.is_active = False
        entitlement.save(update_fields=["is_active"])
        self._audit(event_type="entitlement.revoked", entity=entitlement)
        return entitlement


class CouponService(BaseService):
    @transaction.atomic
    def create(
        self,
        *,
        code: str,
        discount_type: str,
        discount_value: int,
        max_redemptions: int | None = None,
        valid_until=None,
        is_active: bool = True,
        metadata: dict | None = None,
    ):
        coupon = Coupon.objects.create(
            organization=self.organization,
            code=code.upper(),
            discount_type=discount_type,
            discount_value=discount_value,
            max_redemptions=max_redemptions,
            valid_until=valid_until,
            is_active=is_active,
            metadata=metadata or {},
        )
        self._audit(
            event_type="coupon.created",
            entity=coupon,
            payload={"coupon_id": str(coupon.id)},
        )
        self._emit_webhooks(
            event_type="coupon.created", payload={"coupon_id": str(coupon.id)}
        )
        return coupon

    @transaction.atomic
    def update(self, coupon: Coupon, **changes):
        for field in (
            "code",
            "discount_type",
            "discount_value",
            "max_redemptions",
            "valid_until",
            "is_active",
            "metadata",
        ):
            if field in changes:
                setattr(
                    coupon,
                    field,
                    changes[field] if field != "code" else changes[field].upper(),
                )
        coupon.save()
        self._audit(event_type="coupon.updated", entity=coupon, payload=changes)
        self._emit_webhooks(
            event_type="coupon.updated",
            payload={"coupon_id": str(coupon.id), "changes": changes},
        )
        return coupon

    @transaction.atomic
    def redeem(self, coupon: Coupon):
        if not coupon.is_active:
            raise ValidationError("Coupon is inactive.")
        if coupon.valid_until and coupon.valid_until < timezone.now():
            raise ValidationError("Coupon has expired.")
        if (
            coupon.max_redemptions is not None
            and coupon.times_redeemed >= coupon.max_redemptions
        ):
            raise ValidationError("Coupon redemption limit reached.")
        coupon.times_redeemed += 1
        coupon.save(update_fields=["times_redeemed"])
        self._audit(
            event_type="coupon.redeemed",
            entity=coupon,
            payload={"times_redeemed": coupon.times_redeemed},
        )
        self._emit_webhooks(
            event_type="coupon.redeemed",
            payload={
                "coupon_id": str(coupon.id),
                "times_redeemed": coupon.times_redeemed,
            },
        )
        return coupon

    @transaction.atomic
    def delete(self, coupon: Coupon):
        coupon.is_active = False
        coupon.save(update_fields=["is_active"])
        self._audit(event_type="coupon.deleted", entity=coupon)
        self._emit_webhooks(
            event_type="coupon.deleted", payload={"coupon_id": str(coupon.id)}
        )
        return coupon


class WebhookDispatchService(BaseService):
    @transaction.atomic
    def register_endpoint(
        self,
        *,
        url: str,
        description: str = "",
        secret: str = "",
        is_active: bool = True,
    ):
        endpoint = WebhookEndpoint.objects.create(
            organization=self.organization,
            url=url,
            description=description,
            secret=secret,
            is_active=is_active,
        )
        self._audit(
            event_type="webhook.endpoint_created", entity=endpoint, payload={"url": url}
        )
        self._emit_webhooks(
            event_type="webhook.endpoint_created",
            payload={"webhook_endpoint_id": str(endpoint.id), "url": url},
        )
        return endpoint

    @transaction.atomic
    def remove_endpoint(self, endpoint: WebhookEndpoint):
        endpoint.is_active = False
        endpoint.save(update_fields=["is_active"])
        self._audit(event_type="webhook.endpoint_removed", entity=endpoint)
        self._emit_webhooks(
            event_type="webhook.endpoint_removed",
            payload={"webhook_endpoint_id": str(endpoint.id)},
        )
        return endpoint

    @transaction.atomic
    def queue(self, *, event_type: str, payload: dict, endpoint_url: str):
        webhook_event = self._webhook(
            event_type=event_type, payload=payload, endpoint_url=endpoint_url
        )
        self._audit(event_type="webhook.queued", entity=webhook_event, payload=payload)
        return webhook_event
