from __future__ import annotations

from .models import Coupon, Customer, DunningAttempt, Entitlement, Invoice, Payment, PaymentMethod, Plan, Subscription, WebhookEndpoint, WebhookEvent


def customers_for_organization(organization):
    return Customer.objects.filter(organization=organization, deleted_at__isnull=True)


def plans_for_organization(organization):
    return Plan.objects.filter(organization=organization, deleted_at__isnull=True)


def subscriptions_for_organization(organization):
    return Subscription.objects.filter(organization=organization)


def invoices_for_organization(organization):
    return Invoice.objects.filter(organization=organization)


def payments_for_organization(organization):
    return Payment.objects.filter(organization=organization)


def payment_methods_for_customer(organization, customer):
    return PaymentMethod.objects.filter(organization=organization, customer=customer)


def coupon_for_code(organization, code: str):
    return Coupon.objects.filter(organization=organization, code=code.upper()).first()


def webhook_endpoints_for_organization(organization):
    return WebhookEndpoint.objects.filter(organization=organization)


def webhook_events_for_organization(organization):
    return WebhookEvent.objects.filter(organization=organization)

