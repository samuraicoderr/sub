from __future__ import annotations

from rest_framework import serializers
import re

from src.payment_gateway.subscription_engine.models import (
    AuditLog,
    Coupon,
    Customer,
    DunningAttempt,
    Entitlement,
    Invoice,
    Payment,
    PaymentMethod,
    Plan,
    Subscription,
    WebhookEndpoint,
    WebhookEvent,
)


def _scope_queryset(queryset, organization):
    if organization is None:
        return queryset
    return queryset.filter(organization=organization)


class ObjectSerializer(serializers.ModelSerializer):
    object = serializers.SerializerMethodField()

    def get_object(self, obj):
        name = obj.__class__.__name__
        return re.sub(r"(?<!^)(?=[A-Z])", "_", name).lower()


class OrganizationScopedSerializer(ObjectSerializer):
    scoped_related_fields: tuple[tuple[str, type], ...] = ()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        organization = self.context.get("organization")
        for field_name, model in self.scoped_related_fields:
            field = self.fields.get(field_name)
            if field is not None and hasattr(field, "queryset"):
                field.queryset = _scope_queryset(model.objects.all(), organization)


class CustomerSerializer(OrganizationScopedSerializer):
    class Meta:
        model = Customer
        fields = ("id", "object", "external_id", "email", "name", "metadata", "deleted_at", "created_at", "updated_at")
        read_only_fields = ("id", "object", "deleted_at", "created_at", "updated_at")


class PlanSerializer(OrganizationScopedSerializer):
    class Meta:
        model = Plan
        fields = ("id", "object", "name", "amount", "currency", "interval", "interval_count", "trial_period_days", "is_active", "metadata", "deleted_at", "created_at", "updated_at")
        read_only_fields = ("id", "object", "deleted_at", "created_at", "updated_at")


class PaymentMethodSerializer(OrganizationScopedSerializer):
    scoped_related_fields = (("customer", Customer),)
    customer = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all())

    class Meta:
        model = PaymentMethod
        fields = (
            "id",
            "object",
            "customer",
            "type",
            "nomba_token",
            "last4",
            "expiry_month",
            "expiry_year",
            "is_default",
            "is_active",
            "metadata",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "object", "created_at", "updated_at")


class SubscriptionSerializer(OrganizationScopedSerializer):
    scoped_related_fields = (("customer", Customer), ("plan", Plan), ("payment_method", PaymentMethod))
    customer = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all())
    plan = serializers.PrimaryKeyRelatedField(queryset=Plan.objects.all())
    payment_method = serializers.PrimaryKeyRelatedField(queryset=PaymentMethod.objects.all(), required=False, allow_null=True)

    class Meta:
        model = Subscription
        fields = (
            "id",
            "object",
            "customer",
            "plan",
            "status",
            "current_period_start",
            "current_period_end",
            "trial_start",
            "trial_end",
            "canceled_at",
            "cancel_at_period_end",
            "payment_method",
            "idempotency_key",
            "metadata",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "object", "status", "current_period_start", "current_period_end", "trial_start", "trial_end", "canceled_at", "created_at", "updated_at")


class InvoiceSerializer(OrganizationScopedSerializer):
    scoped_related_fields = (("subscription", Subscription), ("customer", Customer))
    subscription = serializers.PrimaryKeyRelatedField(queryset=Subscription.objects.all())
    customer = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all())

    class Meta:
        model = Invoice
        fields = (
            "id",
            "object",
            "subscription",
            "customer",
            "amount_due",
            "amount_paid",
            "status",
            "due_date",
            "paid_at",
            "period_start",
            "period_end",
            "proration_amount",
            "idempotency_key",
            "metadata",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "object", "amount_paid", "status", "paid_at", "created_at", "updated_at")


class PaymentSerializer(OrganizationScopedSerializer):
    scoped_related_fields = (("invoice", Invoice), ("payment_method", PaymentMethod))
    invoice = serializers.PrimaryKeyRelatedField(queryset=Invoice.objects.all())
    payment_method = serializers.PrimaryKeyRelatedField(queryset=PaymentMethod.objects.all())

    class Meta:
        model = Payment
        fields = (
            "id",
            "object",
            "invoice",
            "payment_method",
            "amount",
            "status",
            "nomba_reference",
            "failure_code",
            "failure_message",
            "paid_at",
            "idempotency_key",
            "metadata",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "object", "status", "nomba_reference", "failure_code", "failure_message", "paid_at", "created_at", "updated_at")


class DunningAttemptSerializer(OrganizationScopedSerializer):
    scoped_related_fields = (("invoice", Invoice), ("subscription", Subscription), ("payment", Payment))
    invoice = serializers.PrimaryKeyRelatedField(queryset=Invoice.objects.all())
    subscription = serializers.PrimaryKeyRelatedField(queryset=Subscription.objects.all())
    payment = serializers.PrimaryKeyRelatedField(queryset=Payment.objects.all(), required=False, allow_null=True)

    class Meta:
        model = DunningAttempt
        fields = (
            "id",
            "object",
            "invoice",
            "subscription",
            "attempt_number",
            "status",
            "scheduled_at",
            "attempted_at",
            "payment",
            "next_attempt_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "object", "status", "attempted_at", "created_at", "updated_at")


class EntitlementSerializer(OrganizationScopedSerializer):
    scoped_related_fields = (("customer", Customer), ("subscription", Subscription))
    customer = serializers.PrimaryKeyRelatedField(queryset=Customer.objects.all())
    subscription = serializers.PrimaryKeyRelatedField(queryset=Subscription.objects.all())

    class Meta:
        model = Entitlement
        fields = ("id", "object", "customer", "subscription", "feature_key", "is_active", "valid_until", "created_at", "updated_at")
        read_only_fields = ("id", "object", "created_at", "updated_at")


class AuditLogSerializer(ObjectSerializer):
    class Meta:
        model = AuditLog
        fields = ("id", "object", "actor", "event_type", "entity_type", "entity_id", "payload", "ip_address", "created_at")
        read_only_fields = fields


class WebhookEndpointSerializer(ObjectSerializer):
    class Meta:
        model = WebhookEndpoint
        fields = ("id", "object", "url", "description", "secret", "is_active", "created_at", "updated_at")
        read_only_fields = ("id", "object", "created_at", "updated_at")


class WebhookEventSerializer(ObjectSerializer):
    class Meta:
        model = WebhookEvent
        fields = (
            "id",
            "object",
            "event_type",
            "payload",
            "endpoint_url",
            "status",
            "attempt_count",
            "last_attempted_at",
            "next_retry_at",
            "delivered_at",
            "response_status_code",
            "signature",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class CouponSerializer(ObjectSerializer):
    class Meta:
        model = Coupon
        fields = (
            "id",
            "object",
            "code",
            "discount_type",
            "discount_value",
            "max_redemptions",
            "times_redeemed",
            "valid_until",
            "is_active",
            "metadata",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "object", "times_redeemed", "created_at", "updated_at")
