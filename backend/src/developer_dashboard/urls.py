from rest_framework.routers import DefaultRouter

from src.developer_dashboard.views import (
    AuditLogDashboardViewSet,
    CouponDashboardViewSet,
    CustomerDashboardViewSet,
    DashboardSummaryViewSet,
    DunningAttemptDashboardViewSet,
    EntitlementDashboardViewSet,
    InvoiceDashboardViewSet,
    PaymentDashboardViewSet,
    PlanDashboardViewSet,
    SubscriptionDashboardViewSet,
    WebhookEndpointDashboardViewSet,
    WebhookEventDashboardViewSet,
)

app_name = "developer_dashboard"

developer_dashboard_router = DefaultRouter()
developer_dashboard_router.register(r"summary", DashboardSummaryViewSet, basename="dashboard-summary")
developer_dashboard_router.register(r"customers", CustomerDashboardViewSet, basename="dashboard-customers")
developer_dashboard_router.register(r"plans", PlanDashboardViewSet, basename="dashboard-plans")
developer_dashboard_router.register(r"subscriptions", SubscriptionDashboardViewSet, basename="dashboard-subscriptions")
developer_dashboard_router.register(r"invoices", InvoiceDashboardViewSet, basename="dashboard-invoices")
developer_dashboard_router.register(r"payments", PaymentDashboardViewSet, basename="dashboard-payments")
developer_dashboard_router.register(r"dunning-attempts", DunningAttemptDashboardViewSet, basename="dashboard-dunning-attempts")
developer_dashboard_router.register(r"entitlements", EntitlementDashboardViewSet, basename="dashboard-entitlements")
developer_dashboard_router.register(r"webhooks/endpoints", WebhookEndpointDashboardViewSet, basename="dashboard-webhook-endpoints")
developer_dashboard_router.register(r"webhooks/events", WebhookEventDashboardViewSet, basename="dashboard-webhook-events")
developer_dashboard_router.register(r"coupons", CouponDashboardViewSet, basename="dashboard-coupons")
developer_dashboard_router.register(r"audit-logs", AuditLogDashboardViewSet, basename="dashboard-audit-logs")
