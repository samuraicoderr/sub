from __future__ import annotations

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from src.lib.utils.uuid7 import uuid7


class OrganizationScopedModel(models.Model):
    organization = models.ForeignKey(
        "organizations.Organization",
        on_delete=models.CASCADE,
        related_name="%(class)ss",
    )

    class Meta:
        abstract = True


class TimestampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class SoftDeleteModel(models.Model):
    deleted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        abstract = True

    def delete(self, using=None, keep_parents=False):
        self.deleted_at = timezone.now()
        self.save(update_fields=["deleted_at"])


class ImmutableModel(models.Model):
    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        if self.pk and self.__class__.objects.filter(pk=self.pk).exists():
            raise ValidationError(f"{self.__class__.__name__} is immutable.")
        return super().save(*args, **kwargs)

    def delete(self, using=None, keep_parents=False):
        raise ValidationError(f"{self.__class__.__name__} cannot be deleted.")


class Customer(OrganizationScopedModel, SoftDeleteModel, TimestampedModel):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    external_id = models.CharField(max_length=255)
    email = models.EmailField()
    name = models.CharField(max_length=255)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "external_id"],
                name="uniq_customer_external_id_per_org",
            ),
        ]
        indexes = [
            models.Index(fields=["organization", "external_id"]),
            models.Index(fields=["organization", "email"]),
        ]

    def __str__(self) -> str:
        return f"{self.name} <{self.email}>"


class Plan(OrganizationScopedModel, SoftDeleteModel, TimestampedModel):
    class Interval(models.TextChoices):
        WEEKLY = "weekly", "Weekly"
        MONTHLY = "monthly", "Monthly"
        ANNUAL = "annual", "Annual"
        CUSTOM = "custom", "Custom"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    name = models.CharField(max_length=255)
    amount = models.PositiveIntegerField()
    currency = models.CharField(max_length=3, default="NGN")
    interval = models.CharField(max_length=16, choices=Interval.choices)
    interval_count = models.PositiveIntegerField(default=1)
    trial_period_days = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    settlement_bank = models.ForeignKey(
        "subscription_engine.SettlementBank",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="plans",
    )
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "name"], name="uniq_plan_name_per_org"
            ),
        ]
        indexes = [
            models.Index(fields=["organization", "is_active"]),
            models.Index(fields=["organization", "interval"]),
        ]

    def __str__(self) -> str:
        return self.name


class PaymentMethod(OrganizationScopedModel, TimestampedModel):
    class MethodType(models.TextChoices):
        CARD = "card", "Card"
        BANK_DEBIT = "bank_debit", "Bank Debit"
        MANDATE = "mandate", "Mandate"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    customer = models.ForeignKey(
        Customer, on_delete=models.CASCADE, related_name="payment_methods"
    )
    type = models.CharField(max_length=16, choices=MethodType.choices)
    nomba_token = models.CharField(max_length=255)
    last4 = models.CharField(max_length=4, blank=True, default="")
    expiry_month = models.CharField(max_length=2, blank=True, default="")
    expiry_year = models.CharField(max_length=4, blank=True, default="")
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-is_default", "-created_at"]
        indexes = [
            models.Index(fields=["organization", "customer"]),
            models.Index(fields=["organization", "is_default"]),
        ]

    def __str__(self) -> str:
        return f"{self.customer_id}:{self.type}:{self.last4}"


class Subscription(OrganizationScopedModel, TimestampedModel):
    class Status(models.TextChoices):
        TRIALING = "trialing", "Trialing"
        ACTIVE = "active", "Active"
        PAST_DUE = "past_due", "Past Due"
        UNPAID = "unpaid", "Unpaid"
        CANCELED = "canceled", "Canceled"
        INCOMPLETE = "incomplete", "Incomplete"
        INCOMPLETE_EXPIRED = "incomplete_expired", "Incomplete Expired"

    ALLOWED_TRANSITIONS = {
        Status.TRIALING: {Status.ACTIVE, Status.CANCELED, Status.PAST_DUE},
        Status.INCOMPLETE: {Status.ACTIVE, Status.INCOMPLETE_EXPIRED, Status.CANCELED},
        Status.ACTIVE: {Status.PAST_DUE, Status.CANCELED},
        Status.PAST_DUE: {
            Status.ACTIVE,
            Status.UNPAID,
            Status.CANCELED,
            Status.INCOMPLETE,
        },
        Status.UNPAID: {Status.ACTIVE, Status.CANCELED, Status.INCOMPLETE},
        Status.CANCELED: {Status.ACTIVE, Status.INCOMPLETE},
        Status.INCOMPLETE_EXPIRED: {Status.INCOMPLETE, Status.CANCELED},
    }

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    customer = models.ForeignKey(
        Customer, on_delete=models.CASCADE, related_name="subscriptions"
    )
    plan = models.ForeignKey(
        Plan,
        on_delete=models.PROTECT,
        related_name="subscriptions",
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=32, choices=Status.choices, default=Status.INCOMPLETE
    )
    amount = models.PositiveIntegerField(null=True, blank=True)
    currency = models.CharField(max_length=3, default="NGN")
    interval = models.CharField(
        max_length=16, choices=Plan.Interval.choices, null=True, blank=True
    )
    interval_count = models.PositiveIntegerField(null=True, blank=True)
    current_period_start = models.DateTimeField()
    current_period_end = models.DateTimeField()
    trial_start = models.DateTimeField(null=True, blank=True)
    trial_end = models.DateTimeField(null=True, blank=True)
    canceled_at = models.DateTimeField(null=True, blank=True)
    cancel_at_period_end = models.BooleanField(default=False)
    payment_method = models.ForeignKey(
        PaymentMethod,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="subscriptions",
    )
    checkout_url = models.URLField(blank=True, default="")
    checkout_reference = models.CharField(max_length=255, blank=True, default="")
    settlement_bank = models.JSONField(null=True, blank=True)
    idempotency_key = models.CharField(max_length=255, blank=True, default="")
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "status"]),
            models.Index(fields=["organization", "current_period_end"]),
            models.Index(fields=["organization", "customer"]),
        ]

    def __str__(self) -> str:
        return f"{self.customer_id}:{self.plan_id}:{self.status}"

    def save(self, *args, **kwargs):
        if self.pk:
            try:
                old_status = Subscription.objects.values_list("status", flat=True).get(
                    pk=self.pk
                )
            except Subscription.DoesNotExist:
                old_status = None
            if old_status and old_status != self.status:
                allowed = self.ALLOWED_TRANSITIONS.get(old_status, set())
                if self.status not in allowed:
                    raise ValidationError(
                        f"Illegal subscription status transition: {old_status} -> {self.status}."
                    )
        return super().save(*args, **kwargs)


class Invoice(OrganizationScopedModel, TimestampedModel):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        OPEN = "open", "Open"
        PAID = "paid", "Paid"
        VOID = "void", "Void"
        UNCOLLECTIBLE = "uncollectible", "Uncollectible"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    subscription = models.ForeignKey(
        Subscription, on_delete=models.CASCADE, related_name="invoices"
    )
    customer = models.ForeignKey(
        Customer, on_delete=models.CASCADE, related_name="invoices"
    )
    amount_due = models.PositiveIntegerField()
    amount_paid = models.PositiveIntegerField(default=0)
    status = models.CharField(
        max_length=32, choices=Status.choices, default=Status.DRAFT
    )
    due_date = models.DateTimeField()
    paid_at = models.DateTimeField(null=True, blank=True)
    period_start = models.DateTimeField()
    period_end = models.DateTimeField()
    proration_amount = models.IntegerField(default=0)
    idempotency_key = models.CharField(max_length=255, blank=True, default="")
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "status"]),
            models.Index(fields=["organization", "customer"]),
            models.Index(fields=["organization", "subscription"]),
        ]

    def __str__(self) -> str:
        return f"{self.subscription_id}:{self.amount_due}:{self.status}"

    def delete(self, using=None, keep_parents=False):
        raise ValidationError("Invoice cannot be deleted.")


class Payment(OrganizationScopedModel, TimestampedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCEEDED = "succeeded", "Succeeded"
        FAILED = "failed", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    invoice = models.ForeignKey(
        Invoice, on_delete=models.CASCADE, related_name="payments"
    )
    payment_method = models.ForeignKey(
        PaymentMethod, on_delete=models.PROTECT, related_name="payments"
    )
    amount = models.PositiveIntegerField()
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.PENDING
    )
    nomba_reference = models.CharField(max_length=255, blank=True, default="")
    failure_code = models.CharField(max_length=64, blank=True, default="")
    failure_message = models.TextField(blank=True, default="")
    paid_at = models.DateTimeField(null=True, blank=True)
    idempotency_key = models.CharField(max_length=255, blank=True, default="")
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "status"]),
            models.Index(fields=["organization", "invoice"]),
            models.Index(fields=["organization", "nomba_reference"]),
        ]

    def __str__(self) -> str:
        return f"{self.invoice_id}:{self.amount}:{self.status}"

    def delete(self, using=None, keep_parents=False):
        raise ValidationError("Payment cannot be deleted.")


class DunningAttempt(OrganizationScopedModel, TimestampedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        SUCCEEDED = "succeeded", "Succeeded"
        FAILED = "failed", "Failed"
        ABANDONED = "abandoned", "Abandoned"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    invoice = models.ForeignKey(
        Invoice, on_delete=models.CASCADE, related_name="dunning_attempts"
    )
    subscription = models.ForeignKey(
        Subscription, on_delete=models.CASCADE, related_name="dunning_attempts"
    )
    attempt_number = models.PositiveIntegerField()
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.PENDING
    )
    scheduled_at = models.DateTimeField()
    attempted_at = models.DateTimeField(null=True, blank=True)
    payment = models.ForeignKey(
        Payment,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="dunning_attempts",
    )
    next_attempt_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["attempt_number", "-scheduled_at"]
        indexes = [
            models.Index(fields=["organization", "status"]),
            models.Index(fields=["organization", "scheduled_at"]),
        ]


class Entitlement(OrganizationScopedModel, TimestampedModel):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    customer = models.ForeignKey(
        Customer, on_delete=models.CASCADE, related_name="entitlements"
    )
    subscription = models.ForeignKey(
        Subscription, on_delete=models.CASCADE, related_name="entitlements"
    )
    feature_key = models.CharField(max_length=255)
    is_active = models.BooleanField(default=True)
    valid_until = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["feature_key"]
        indexes = [
            models.Index(fields=["organization", "customer"]),
            models.Index(fields=["organization", "subscription"]),
        ]


class AuditLog(OrganizationScopedModel, ImmutableModel, TimestampedModel):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_logs",
    )
    event_type = models.CharField(max_length=255)
    entity_type = models.CharField(max_length=255)
    entity_id = models.UUIDField()
    payload = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "event_type"]),
            models.Index(fields=["organization", "entity_type", "entity_id"]),
        ]


class WebhookEndpoint(OrganizationScopedModel, TimestampedModel):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    url = models.URLField(unique=True)
    description = models.CharField(max_length=255, blank=True, default="")
    secret = models.CharField(max_length=255, blank=True, default="")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "is_active"]),
        ]

    def __str__(self) -> str:
        return self.url


class WebhookEvent(OrganizationScopedModel, TimestampedModel):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        DELIVERED = "delivered", "Delivered"
        FAILED = "failed", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    event_type = models.CharField(max_length=255)
    payload = models.JSONField(default=dict, blank=True)
    endpoint_url = models.URLField()
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.PENDING
    )
    attempt_count = models.PositiveIntegerField(default=0)
    last_attempted_at = models.DateTimeField(null=True, blank=True)
    next_retry_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    response_status_code = models.PositiveIntegerField(null=True, blank=True)
    signature = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "status"]),
            models.Index(fields=["organization", "event_type"]),
        ]


class SettlementBank(OrganizationScopedModel, SoftDeleteModel, TimestampedModel):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    name = models.CharField(max_length=255)
    bank_code = models.CharField(max_length=16)
    account_number = models.CharField(max_length=20)
    account_name = models.CharField(max_length=255)
    is_default = models.BooleanField(default=False)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["-is_default", "-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "bank_code", "account_number"],
                name="uniq_settlement_bank_per_org",
                condition=models.Q(deleted_at__isnull=True),
            ),
        ]
        indexes = [
            models.Index(fields=["organization", "deleted_at"]),
            models.Index(fields=["organization", "is_default"]),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.account_number})"


class Coupon(OrganizationScopedModel, TimestampedModel):
    class DiscountType(models.TextChoices):
        PERCENTAGE = "percentage", "Percentage"
        FIXED = "fixed", "Fixed"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    code = models.CharField(max_length=64)
    discount_type = models.CharField(max_length=16, choices=DiscountType.choices)
    discount_value = models.PositiveIntegerField()
    max_redemptions = models.PositiveIntegerField(null=True, blank=True)
    times_redeemed = models.PositiveIntegerField(default=0)
    valid_until = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ["code"]
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "code"], name="uniq_coupon_code_per_org"
            ),
        ]
        indexes = [
            models.Index(fields=["organization", "code"]),
            models.Index(fields=["organization", "is_active"]),
        ]
