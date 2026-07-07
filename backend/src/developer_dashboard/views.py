from __future__ import annotations

from django.db.models import Sum
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from src.developer_dashboard.permissions import CanManageSettlementBank
from src.developer_dashboard.serializers import (
    AuditLogSerializer,
    CouponSerializer,
    CustomerSerializer,
    DunningAttemptSerializer,
    EntitlementSerializer,
    InvoiceSerializer,
    OrganizationSecuritySerializer,
    PaymentSerializer,
    PlanSerializer,
    SettlementBankSerializer,
    SubscriptionSerializer,
    WebhookEndpointSerializer,
    WebhookEventSerializer,
)
from src.lib.django.views_mixin import ViewSetHelperMixin
from src.lib.django.viewsets import ServiceBackedModelViewSet
from src.organizations.models import Organization
from src.organizations.permissions import IsOrganizationAdmin, IsOrganizationMember
from src.organizations.services import OrganizationService
from src.payment_gateway.subscription_engine.integrations._base import build_client
from src.payment_gateway.subscription_engine.models import (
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
from src.payment_gateway.subscription_engine.selectors import (
    customers_for_organization,
    invoices_for_organization,
    payments_for_organization,
    plans_for_organization,
    subscriptions_for_organization,
    webhook_endpoints_for_organization,
    webhook_events_for_organization,
)
from src.payment_gateway.subscription_engine.services import (
    CouponService,
    CustomerService,
    InvoiceService,
    PlanService,
    SettlementBankService,
    SubscriptionService,
    WebhookDispatchService,
)


class DashboardModelViewSet(ServiceBackedModelViewSet):
    """Base dashboard viewset: session auth + active organization membership. For authenticated org members accessing the dashboard."""

    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}


class CustomerDashboardViewSet(DashboardModelViewSet):
    """Manage customers from the dashboard. View and update customer records for billing management."""

    serializers = {"default": CustomerSerializer}
    service_class = CustomerService

    def get_queryset(self):
        return customers_for_organization(self.request.organization)


class PlanDashboardViewSet(DashboardModelViewSet):
    """Manage pricing plans from the dashboard. Create and configure plans for your products."""

    serializers = {"default": PlanSerializer}
    service_class = PlanService

    def get_queryset(self):
        return plans_for_organization(self.request.organization)


class SettlementBankDashboardViewSet(DashboardModelViewSet):
    """Manage settlement bank accounts from the dashboard."""

    serializers = {"default": SettlementBankSerializer}
    service_class = SettlementBankService
    permissions = {
        "default": [IsAuthenticated, IsOrganizationMember],
        "create": [IsAuthenticated, IsOrganizationMember, CanManageSettlementBank],
        "update": [IsAuthenticated, IsOrganizationMember, CanManageSettlementBank],
        "partial_update": [
            IsAuthenticated,
            IsOrganizationMember,
            CanManageSettlementBank,
        ],
        "destroy": [IsAuthenticated, IsOrganizationMember, CanManageSettlementBank],
    }

    def get_queryset(self):
        return SettlementBank.objects.filter(
            organization=self.request.organization, deleted_at__isnull=True
        )


class SubscriptionDashboardViewSet(DashboardModelViewSet):
    """Manage subscriptions from the dashboard. View, cancel, reactivate, and change plans for customer subscriptions."""

    serializers = {"default": SubscriptionSerializer}
    service_class = SubscriptionService

    def get_queryset(self):
        return subscriptions_for_organization(self.request.organization).select_related(
            "customer", "plan", "payment_method"
        )

    @action(detail=True, methods=["post"])
    def cancel(self, request, *args, **kwargs):
        """Cancel a subscription from the dashboard. Use at_period_end for graceful cancellation."""
        subscription = self.get_object()
        service = self.get_service()
        subscription = service.cancel(
            subscription, at_period_end=bool(request.data.get("at_period_end", False))
        )
        return Response(self.get_serializer(subscription).data)

    @action(detail=True, methods=["post"])
    def reactivate(self, request, *args, **kwargs):
        """Reactivate a canceled or unpaid subscription from the dashboard."""
        subscription = self.get_object()
        payment_method = None
        if request.data.get("payment_method"):
            payment_method = PaymentMethod.objects.get(
                pk=request.data["payment_method"], organization=request.organization
            )
        service = self.get_service()
        subscription = service.reactivate(subscription, payment_method=payment_method)
        return Response(self.get_serializer(subscription).data)

    @action(detail=True, methods=["post"], url_path="change-plan")
    def change_plan(self, request, *args, **kwargs):
        """Change subscription plan from the dashboard with proration calculation."""
        subscription = self.get_object()
        plan = Plan.objects.get(
            pk=request.data["plan"], organization=request.organization
        )
        service = self.get_service()
        subscription = service.change_plan(
            subscription,
            plan=plan,
            proration_mode=request.data.get("proration_mode", "immediate"),
            proration_amount=int(request.data["proration_amount"])
            if "proration_amount" in request.data
            else None,
        )
        return Response(self.get_serializer(subscription).data)


class InvoiceDashboardViewSet(
    ViewSetHelperMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """View invoices from the dashboard. Read-only access to billing records with void action."""

    serializers = {"default": InvoiceSerializer}
    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    def get_queryset(self):
        return invoices_for_organization(self.request.organization).select_related(
            "subscription", "customer"
        )

    @action(detail=True, methods=["post"])
    def void(self, request, *args, **kwargs):
        """Void an invoice from the dashboard. Marks as void and prevents payment."""
        invoice = self.get_object()
        service = InvoiceService(organization=request.organization, actor=request.user)
        invoice = service.void(invoice)
        return Response(self.get_serializer(invoice).data)


class PaymentDashboardViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View payment attempts from the dashboard. Read-only access to payment history and outcomes."""

    serializers = {"default": PaymentSerializer}
    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    def get_queryset(self):
        return payments_for_organization(self.request.organization).select_related(
            "invoice", "payment_method"
        )


class DunningAttemptDashboardViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View dunning retry attempts from the dashboard. Read-only access to payment recovery efforts."""

    serializers = {"default": DunningAttemptSerializer}
    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    def get_queryset(self):
        return DunningAttempt.objects.filter(
            organization=self.request.organization
        ).select_related("invoice", "subscription", "payment")


class EntitlementDashboardViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View feature entitlements from the dashboard. Read-only access to customer feature grants."""

    serializers = {"default": EntitlementSerializer}
    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    def get_queryset(self):
        return Entitlement.objects.filter(organization=self.request.organization)


class WebhookEndpointDashboardViewSet(
    ViewSetHelperMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Manage webhook endpoints from the dashboard. Configure event notification destinations."""

    serializers = {"default": WebhookEndpointSerializer}
    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    def get_queryset(self):
        return webhook_endpoints_for_organization(self.request.organization)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["organization"] = getattr(self.request, "organization", None)
        return context

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service = WebhookDispatchService(
            organization=request.organization, actor=request.user
        )
        endpoint = service.register_endpoint(**serializer.validated_data)
        return Response(
            self.get_serializer(endpoint).data, status=status.HTTP_201_CREATED
        )

    def destroy(self, request, *args, **kwargs):
        endpoint = self.get_object()
        service = WebhookDispatchService(
            organization=request.organization, actor=request.user
        )
        service.remove_endpoint(endpoint)
        return Response(status=status.HTTP_204_NO_CONTENT)


class WebhookEventDashboardViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View webhook event delivery history from the dashboard. Read-only access to event delivery status."""

    serializers = {"default": WebhookEventSerializer}
    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    def get_queryset(self):
        return webhook_events_for_organization(self.request.organization)


class CouponDashboardViewSet(DashboardModelViewSet):
    """Manage coupons from the dashboard. Create and manage promotional discount codes."""

    serializers = {"default": CouponSerializer}
    service_class = CouponService

    def get_queryset(self):
        return Coupon.objects.filter(organization=self.request.organization)

    @action(detail=True, methods=["post"], url_path="redeem")
    def redeem(self, request, *args, **kwargs):
        """Redeem a coupon from the dashboard. Validates and applies the discount."""
        coupon = self.get_object()
        coupon = self.get_service().redeem(coupon)
        return Response(self.get_serializer(coupon).data)


class AuditLogDashboardViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View audit log trail from the dashboard. Read-only access to state change history for compliance."""

    serializers = {"default": AuditLogSerializer}
    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    def get_queryset(self):
        from src.payment_gateway.subscription_engine.models import AuditLog

        return AuditLog.objects.filter(organization=self.request.organization)


class DashboardSummaryViewSet(ViewSetHelperMixin, viewsets.ViewSet):
    """High-level metrics for the dashboard overview page. Returns MRR, subscription counts, customer counts, and recent activity."""

    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    def list(self, request):
        organization = request.organization

        active_subscriptions = Subscription.objects.filter(
            organization=organization, status=Subscription.Status.ACTIVE
        ).count()
        trialing_subscriptions = Subscription.objects.filter(
            organization=organization, status=Subscription.Status.TRIALING
        ).count()
        past_due_subscriptions = Subscription.objects.filter(
            organization=organization, status=Subscription.Status.PAST_DUE
        ).count()
        unpaid_subscriptions = Subscription.objects.filter(
            organization=organization, status=Subscription.Status.UNPAID
        ).count()
        total_customers = Customer.objects.filter(organization=organization).count()
        active_plans = Plan.objects.filter(
            organization=organization, is_active=True
        ).count()

        open_invoices = Invoice.objects.filter(
            organization=organization,
            status__in=(Invoice.Status.OPEN, Invoice.Status.DRAFT),
        )
        overdue_amount = open_invoices.aggregate(total=Sum("amount_due"))["total"] or 0

        recent_invoices = Invoice.objects.filter(organization=organization).order_by(
            "-created_at"
        )[:5]
        recent_payments = Payment.objects.filter(organization=organization).order_by(
            "-created_at"
        )[:5]

        return Response(
            {
                "active_subscriptions": active_subscriptions,
                "trialing_subscriptions": trialing_subscriptions,
                "past_due_subscriptions": past_due_subscriptions,
                "unpaid_subscriptions": unpaid_subscriptions,
                "total_customers": total_customers,
                "active_plans": active_plans,
                "overdue_amount": overdue_amount,
                "recent_invoices": InvoiceSerializer(recent_invoices, many=True).data,
                "recent_payments": PaymentSerializer(recent_payments, many=True).data,
            }
        )


class OrganizationSecurityDashboardViewSet(ViewSetHelperMixin, viewsets.GenericViewSet):
    """Manage organization security settings: IP whitelist and webhook secret."""

    serializers = {"default": OrganizationSecuritySerializer}
    permissions = {"default": [IsAuthenticated, IsOrganizationAdmin]}

    def list(self, request):
        """Return current security settings (allowed_ips, webhook_secret)."""
        org = request.organization
        serializer = self.get_serializer(
            {"allowed_ips": org.allowed_ips, "webhook_secret": org.webhook_secret}
        )
        return Response(serializer.data)

    @action(detail=False, methods=["put"], url_path="allowed-ips")
    def allowed_ips(self, request):
        """Replace the entire IP allowlist."""
        org = request.organization
        service = OrganizationService(actor=request.user)
        updated = service.set_allowed_ips(
            org, allowlist=request.data.get("allowed_ips", [])
        )
        return Response({"allowed_ips": updated.allowed_ips})


class TransferUtilityDashboardViewSet(ViewSetHelperMixin, viewsets.ViewSet):
    """Proxy Nomba transfer utilities for authenticated dashboard users.

    The dashboard frontend needs bank codes and account lookup to build
    settlement-bank forms, but these endpoints live on Nomba's platform. We
    proxy them through the dashboard surface so the frontend never needs an
    API key for read-only utility calls.
    """

    permissions = {"default": [IsAuthenticated, IsOrganizationMember]}

    @action(detail=False, methods=["get"], url_path="banks")
    def banks(self, request):
        """Return the list of supported bank codes from Nomba."""
        try:
            client = build_client()
            result = client.fetch_bank_codes()
        except Exception as exc:
            raise ValidationError(
                {"detail": f"Could not fetch bank codes: {exc}"}
            ) from exc
        return Response(result)

    @action(detail=False, methods=["post"], url_path="bank/lookup")
    def bank_lookup(self, request):
        """Resolve an account number + bank code to an account name."""
        account_number = request.data.get("accountNumber")
        bank_code = request.data.get("bankCode")
        if not account_number or not bank_code:
            raise ValidationError(
                {"detail": "accountNumber and bankCode are required."}
            )
        try:
            client = build_client()
            result = client.perform_bank_account_lookup(
                {"accountNumber": account_number, "bankCode": bank_code}
            )
        except Exception as exc:
            raise ValidationError(
                {"detail": f"Could not resolve account: {exc}"}
            ) from exc
        return Response(result)
