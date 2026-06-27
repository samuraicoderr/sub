from django.contrib import admin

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
    Subscription,
    WebhookEndpoint,
    WebhookEvent,
)


for model in (
    Customer,
    Plan,
    PaymentMethod,
    Subscription,
    Invoice,
    Payment,
    DunningAttempt,
    Entitlement,
    AuditLog,
    WebhookEndpoint,
    WebhookEvent,
    Coupon,
):
    admin.site.register(model)

