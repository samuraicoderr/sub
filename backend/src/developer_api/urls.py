from django.urls import path
from rest_framework.routers import DefaultRouter

from src.developer_api.views import (
    AuditLogViewSet,
    CouponViewSet,
    CustomerViewSet,
    DunningAttemptViewSet,
    EntitlementViewSet,
    InvoiceViewSet,
    PaymentViewSet,
    PlanViewSet,
    SettlementBankViewSet,
    SubscriptionViewSet,
    WebhookEndpointViewSet,
    WebhookEventViewSet,
    WhoAmIView,
)

app_name = "developer_api"

developer_api_router = DefaultRouter()
developer_api_router.register(
    r"customers", CustomerViewSet, basename="developer-customers"
)
developer_api_router.register(r"plans", PlanViewSet, basename="developer-plans")
developer_api_router.register(
    r"settlement-banks", SettlementBankViewSet, basename="developer-settlement-banks"
)
developer_api_router.register(
    r"subscriptions", SubscriptionViewSet, basename="developer-subscriptions"
)
developer_api_router.register(
    r"invoices", InvoiceViewSet, basename="developer-invoices"
)
developer_api_router.register(
    r"payments", PaymentViewSet, basename="developer-payments"
)
developer_api_router.register(
    r"dunning-attempts", DunningAttemptViewSet, basename="developer-dunning-attempts"
)
developer_api_router.register(
    r"entitlements", EntitlementViewSet, basename="developer-entitlements"
)
developer_api_router.register(
    r"webhooks/endpoints",
    WebhookEndpointViewSet,
    basename="developer-webhook-endpoints",
)
developer_api_router.register(
    r"webhooks/events", WebhookEventViewSet, basename="developer-webhook-events"
)
developer_api_router.register(r"coupons", CouponViewSet, basename="developer-coupons")
developer_api_router.register(
    r"audit-logs", AuditLogViewSet, basename="developer-audit-logs"
)

urlpatterns = [
    path("whoami/", WhoAmIView.as_view(), name="developer-whoami"),
]
