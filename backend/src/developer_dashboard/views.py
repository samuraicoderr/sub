from __future__ import annotations

from django.db.models import Count, Sum
from rest_framework import mixins, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from src.developer_api.serializers import (
    AuditLogSerializer,
    CouponSerializer,
    CustomerSerializer,
    DunningAttemptSerializer,
    EntitlementSerializer,
    InvoiceSerializer,
    PaymentMethodSerializer,
    PaymentSerializer,
    PlanSerializer,
    SubscriptionSerializer,
    WebhookEndpointSerializer,
    WebhookEventSerializer,
)
from src.organizations.permissions import IsOrganizationMember
from src.payment_gateway.subscription_engine.models import (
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
from src.payment_gateway.subscription_engine.services import (
    CouponService,
    CustomerService,
    DunningService,
    EntitlementService,
    InvoiceService,
    PaymentMethodService,
    PaymentService,
    PlanService,
    SubscriptionService,
    WebhookDispatchService,
)


class DashboardModelViewSet(viewsets.ModelViewSet):
    """Base viewset for dashboard CRUD using session auth and org membership."""

    permission_classes = [IsAuthenticated, IsOrganizationMember]
    service_class = None

    def get_service(self):
        if self.service_class is None:
            return None
        return self.service_class(
            organization=self.request.organization,
            actor=self.request.user,
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["organization"] = getattr(self.request, "organization", None)
        return context

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service = self.get_service()
        instance = service.create(**serializer.validated_data)
        output = self.get_serializer(instance)
        return Response(output.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        service = self.get_service()
        instance = service.update(instance, **serializer.validated_data)
        output = self.get_serializer(instance)
        return Response(output.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        service = self.get_service()
        if service and hasattr(service, "delete"):
            service.delete(instance)
        else:
            instance.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class CustomerDashboardViewSet(DashboardModelViewSet):
    serializer_class = CustomerSerializer
    service_class = CustomerService

    def get_queryset(self):
        return Customer.objects.filter(organization=self.request.organization)


class PlanDashboardViewSet(DashboardModelViewSet):
    serializer_class = PlanSerializer
    service_class = PlanService

    def get_queryset(self):
        return Plan.objects.filter(organization=self.request.organization)


class SubscriptionDashboardViewSet(DashboardModelViewSet):
    serializer_class = SubscriptionSerializer
    service_class = SubscriptionService

    def get_queryset(self):
        return Subscription.objects.filter(
            organization=self.request.organization
        ).select_related("customer", "plan", "payment_method")

    @action(detail=True, methods=["post"])
    def cancel(self, request, *args, **kwargs):
        subscription = self.get_object()
        service = self.get_service()
        subscription = service.cancel(
            subscription, at_period_end=bool(request.data.get("at_period_end", False))
        )
        return Response(self.get_serializer(subscription).data)

    @action(detail=True, methods=["post"])
    def reactivate(self, request, *args, **kwargs):
        subscription = self.get_object()
        payment_method = None
        if request.data.get("payment_method"):
            payment_method = PaymentMethod.objects.get(
                pk=request.data["payment_method"], organization=self.request.organization
            )
        service = self.get_service()
        subscription = service.reactivate(subscription, payment_method=payment_method)
        return Response(self.get_serializer(subscription).data)

    @action(detail=True, methods=["post"])
    def change_plan(self, request, *args, **kwargs):
        subscription = self.get_object()
        plan = Plan.objects.get(pk=request.data["plan"], organization=self.request.organization)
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
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        return Invoice.objects.filter(
            organization=self.request.organization
        ).select_related("subscription", "customer")

    @action(detail=True, methods=["post"])
    def void(self, request, *args, **kwargs):
        invoice = self.get_object()
        service = InvoiceService(organization=self.request.organization, actor=request.user)
        invoice = service.void(invoice)
        return Response(self.get_serializer(invoice).data)


class PaymentDashboardViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        return Payment.objects.filter(organization=self.request.organization).select_related(
            "invoice", "payment_method"
        )


class DunningAttemptDashboardViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = DunningAttemptSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        return DunningAttempt.objects.filter(
            organization=self.request.organization
        ).select_related("invoice", "subscription", "payment")


class EntitlementDashboardViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = EntitlementSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        return Entitlement.objects.filter(organization=self.request.organization)


class WebhookEndpointDashboardViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = WebhookEndpointSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        return WebhookEndpoint.objects.filter(organization=self.request.organization)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service = WebhookDispatchService(
            organization=self.request.organization, actor=request.user
        )
        endpoint = service.register_endpoint(**serializer.validated_data)
        return Response(self.get_serializer(endpoint).data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        endpoint = self.get_object()
        service = WebhookDispatchService(
            organization=self.request.organization, actor=request.user
        )
        service.remove_endpoint(endpoint)
        return Response(status=status.HTTP_204_NO_CONTENT)


class WebhookEventDashboardViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = WebhookEventSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        return WebhookEvent.objects.filter(organization=self.request.organization)


class CouponDashboardViewSet(DashboardModelViewSet):
    serializer_class = CouponSerializer
    service_class = CouponService

    def get_queryset(self):
        return Coupon.objects.filter(organization=self.request.organization)

    @action(detail=True, methods=["post"])
    def redeem(self, request, *args, **kwargs):
        coupon = self.get_object()
        coupon = self.get_service().redeem(coupon)
        return Response(self.get_serializer(coupon).data)


class AuditLogDashboardViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated, IsOrganizationMember]

    def get_queryset(self):
        from src.payment_gateway.subscription_engine.models import AuditLog

        return AuditLog.objects.filter(organization=self.request.organization)


class DashboardSummaryViewSet(viewsets.ViewSet):
    """High-level metrics for the dashboard overview page."""

    permission_classes = [IsAuthenticated, IsOrganizationMember]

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
        active_plans = Plan.objects.filter(organization=organization, is_active=True).count()

        open_invoices = Invoice.objects.filter(
            organization=organization, status__in=(Invoice.Status.OPEN, Invoice.Status.DRAFT)
        )
        overdue_amount = open_invoices.aggregate(total=Sum("amount_due"))["total"] or 0

        recent_invoices = Invoice.objects.filter(organization=organization).order_by("-created_at")[:5]
        recent_payments = Payment.objects.filter(organization=organization).order_by("-created_at")[:5]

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
