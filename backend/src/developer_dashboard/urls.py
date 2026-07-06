from rest_framework.routers import SimpleRouter

from src.developer_dashboard.views import (
    AuditLogDashboardViewSet,
    CouponDashboardViewSet,
    CustomerDashboardViewSet,
    DashboardSummaryViewSet,
    DunningAttemptDashboardViewSet,
    EntitlementDashboardViewSet,
    InvoiceDashboardViewSet,
    OrganizationSecurityDashboardViewSet,
    PaymentDashboardViewSet,
    PlanDashboardViewSet,
    SettlementBankDashboardViewSet,
    SubscriptionDashboardViewSet,
    TransferUtilityDashboardViewSet,
    WebhookEndpointDashboardViewSet,
    WebhookEventDashboardViewSet,
)

app_name = "developer_dashboard"

developer_dashboard_router = SimpleRouter()
developer_dashboard_router.register(
    r"dashboard/summary", DashboardSummaryViewSet, basename="dashboard-summary"
)
developer_dashboard_router.register(
    r"dashboard/customers", CustomerDashboardViewSet, basename="dashboard-customers"
)
developer_dashboard_router.register(
    r"dashboard/plans", PlanDashboardViewSet, basename="dashboard-plans"
)
developer_dashboard_router.register(
    r"dashboard/settlement-banks",
    SettlementBankDashboardViewSet,
    basename="dashboard-settlement-banks",
)
developer_dashboard_router.register(
    r"dashboard/subscriptions",
    SubscriptionDashboardViewSet,
    basename="dashboard-subscriptions",
)
developer_dashboard_router.register(
    r"dashboard/invoices", InvoiceDashboardViewSet, basename="dashboard-invoices"
)
developer_dashboard_router.register(
    r"dashboard/payments", PaymentDashboardViewSet, basename="dashboard-payments"
)
developer_dashboard_router.register(
    r"dashboard/dunning-attempts",
    DunningAttemptDashboardViewSet,
    basename="dashboard-dunning-attempts",
)
developer_dashboard_router.register(
    r"dashboard/entitlements",
    EntitlementDashboardViewSet,
    basename="dashboard-entitlements",
)
developer_dashboard_router.register(
    r"dashboard/webhooks/endpoints",
    WebhookEndpointDashboardViewSet,
    basename="dashboard-webhook-endpoints",
)
developer_dashboard_router.register(
    r"dashboard/webhooks/events",
    WebhookEventDashboardViewSet,
    basename="dashboard-webhook-events",
)
developer_dashboard_router.register(
    r"dashboard/coupons", CouponDashboardViewSet, basename="dashboard-coupons"
)
developer_dashboard_router.register(
    r"dashboard/audit-logs", AuditLogDashboardViewSet, basename="dashboard-audit-logs"
)
developer_dashboard_router.register(
    r"dashboard/organization/security",
    OrganizationSecurityDashboardViewSet,
    basename="dashboard-organization-security",
)
developer_dashboard_router.register(
    r"dashboard/transfers",
    TransferUtilityDashboardViewSet,
    basename="dashboard-transfers",
)
