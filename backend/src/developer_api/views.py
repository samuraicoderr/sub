from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed
from rest_framework.response import Response

from src.developer_api.permissions import CanCreateSettlementBank, IsAPIKeyAuthenticated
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
    SettlementBankSerializer,
    SubscriptionSerializer,
    WebhookEndpointSerializer,
    WebhookEventSerializer,
    WhoAmISerializer,
)
from src.lib.django.views_mixin import ViewSetHelperMixin
from src.lib.django.viewsets import ServiceBackedModelViewSet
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
    coupon_for_code,
    customers_for_organization,
    invoices_for_organization,
    payment_methods_for_customer,
    payments_for_organization,
    plans_for_organization,
    subscriptions_for_organization,
    webhook_endpoints_for_organization,
    webhook_events_for_organization,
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
    SettlementBankService,
    SubscriptionService,
    WebhookDispatchService,
)


class OrgScopedModelViewSet(ServiceBackedModelViewSet):
    """Public API surface: API-key auth, organization resolved from the key. Base class for all developer API endpoints."""

    authentication_classes = []
    permissions = {"default": [IsAPIKeyAuthenticated]}

    def get_queryset(self):
        raise NotImplementedError


class CustomerViewSet(OrgScopedModelViewSet):
    """Manage customers - billable end-users. Supports CRUD operations and payment method management."""

    serializers = {"default": CustomerSerializer}
    service_class = CustomerService

    def get_queryset(self):
        return customers_for_organization(self.request.organization)

    @action(detail=True, methods=["get", "post"], url_path="payment-methods")
    def payment_methods(self, request, *args, **kwargs):
        """GET: List payment methods for a customer. POST: Attach a new payment method (card, bank debit, or mandate)."""
        customer = self.get_object()
        if request.method.lower() == "get":
            serializer = PaymentMethodSerializer(
                payment_methods_for_customer(request.organization, customer), many=True
            )
            return Response(serializer.data)
        serializer = PaymentMethodSerializer(
            data={**request.data, "customer": str(customer.pk)}
        )
        serializer.is_valid(raise_exception=True)
        service = PaymentMethodService(
            organization=request.organization, actor=getattr(request, "user", None)
        )
        payment_method = service.attach(customer=customer, **serializer.validated_data)
        return Response(
            PaymentMethodSerializer(payment_method).data, status=status.HTTP_201_CREATED
        )

    @action(
        detail=True,
        methods=["delete"],
        url_path=r"payment-methods/(?P<payment_method_id>[^/.]+)",
    )
    def delete_payment_method(self, request, payment_method_id=None, **kwargs):
        """Detach a payment method from a customer. Marks as inactive and removes default status."""
        customer = self.get_object()
        payment_method = PaymentMethod.objects.get(
            pk=payment_method_id, customer=customer, organization=request.organization
        )
        service = PaymentMethodService(
            organization=request.organization, actor=getattr(request, "user", None)
        )
        service.detach(payment_method)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(
        detail=True,
        methods=["post"],
        url_path=r"payment-methods/(?P<payment_method_id>[^/.]+)/set-default",
    )
    def set_default_payment_method(self, request, payment_method_id=None, **kwargs):
        """Set a payment method as the default for automatic charges."""
        customer = self.get_object()
        payment_method = PaymentMethod.objects.get(
            pk=payment_method_id, customer=customer, organization=request.organization
        )
        service = PaymentMethodService(
            organization=request.organization, actor=getattr(request, "user", None)
        )
        payment_method = service.set_default(payment_method)
        return Response(PaymentMethodSerializer(payment_method).data)


class PlanViewSet(OrgScopedModelViewSet):
    """Manage pricing plans. Define what you sell and its pricing structure."""

    serializers = {"default": PlanSerializer}
    service_class = PlanService

    def get_queryset(self):
        return plans_for_organization(self.request.organization)


class SettlementBankViewSet(OrgScopedModelViewSet):
    """Manage settlement bank accounts. List is always allowed; create/destroy gated by org settlement settings."""

    serializers = {"default": SettlementBankSerializer}
    service_class = SettlementBankService
    permissions = {
        "default": [IsAPIKeyAuthenticated],
        "create": [IsAPIKeyAuthenticated, CanCreateSettlementBank],
        "update": [IsAPIKeyAuthenticated, CanCreateSettlementBank],
        "partial_update": [IsAPIKeyAuthenticated, CanCreateSettlementBank],
        "destroy": [IsAPIKeyAuthenticated, CanCreateSettlementBank],
    }

    def get_queryset(self):
        return SettlementBank.objects.filter(
            organization=self.request.organization, deleted_at__isnull=True
        )


class SubscriptionViewSet(OrgScopedModelViewSet):
    """Manage subscriptions - the contract between customer and plan. Supports cancel, reactivate, and plan change operations."""

    serializers = {"default": SubscriptionSerializer}
    service_class = SubscriptionService

    def get_queryset(self):
        return subscriptions_for_organization(self.request.organization)

    @action(detail=True, methods=["post"])
    def cancel(self, request, *args, **kwargs):
        """Cancel a subscription. Use at_period_end=true for graceful cancellation at renewal."""
        subscription = self.get_object()
        service = self.get_service()
        subscription = service.cancel(
            subscription, at_period_end=bool(request.data.get("at_period_end", False))
        )
        return Response(self.get_serializer(subscription).data)

    @action(detail=True, methods=["post"], url_path="reactivate")
    def reactivate(self, request, *args, **kwargs):
        """Reactivate a canceled or unpaid subscription. Optionally update payment method."""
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
        """Change subscription plan with proration. Supports immediate, next_cycle, or none proration modes."""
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

    def destroy(self, request, *args, **kwargs):
        raise MethodNotAllowed("DELETE")


class InvoiceViewSet(
    ViewSetHelperMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Manage invoices - financial records of what is owed per billing cycle. Read-only with void and pay actions."""

    serializers = {"default": InvoiceSerializer}
    permissions = {"default": [IsAPIKeyAuthenticated]}

    def get_queryset(self):
        return invoices_for_organization(self.request.organization)

    @action(detail=True, methods=["post"], url_path="void")
    def void(self, request, *args, **kwargs):
        """Void an invoice. Marks as void and prevents payment. Use for correcting errors."""
        invoice = self.get_object()
        service = InvoiceService(
            organization=request.organization, actor=getattr(request, "user", None)
        )
        invoice = service.void(invoice)
        return Response(self.get_serializer(invoice).data)

    @action(detail=True, methods=["post"], url_path="pay")
    def pay(self, request, *args, **kwargs):
        """Manually trigger payment for an open invoice using a specified payment method. Supports card and mandate payments."""
        invoice = self.get_object()
        payment_method = PaymentMethod.objects.get(
            pk=request.data["payment_method"], organization=request.organization
        )
        payment_service = PaymentService(
            organization=request.organization, actor=getattr(request, "user", None)
        )
        payment = payment_service.create(
            invoice=invoice,
            payment_method=payment_method,
            amount=invoice.amount_due,
            idempotency_key=request.headers.get("Idempotency-Key", ""),
        )
        if (
            payment_method.type == PaymentMethod.MethodType.MANDATE
            and payment_method.metadata.get("mandate_id")
        ):
            result = payment_service.debit_mandate(
                payment=payment, mandate_id=payment_method.metadata["mandate_id"]
            )
            if str(result.get("code")) == "00":
                payment_service.succeed(
                    payment, nomba_reference=result.get("data", {}).get("mandateId", "")
                )
                invoice = InvoiceService(
                    organization=request.organization,
                    actor=getattr(request, "user", None),
                ).mark_paid(invoice)
            else:
                payment_service.fail(
                    payment,
                    failure_code=str(result.get("code", "")),
                    failure_message=str(result.get("description", "")),
                )
        return Response(
            {
                "payment": PaymentSerializer(payment).data,
                "invoice": InvoiceSerializer(invoice).data,
            }
        )


class PaymentViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View payment attempts and their outcomes. Read-only for audit and reconciliation."""

    serializers = {"default": PaymentSerializer}
    permissions = {"default": [IsAPIKeyAuthenticated]}

    def get_queryset(self):
        return payments_for_organization(self.request.organization)


class DunningAttemptViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View dunning retry attempts and their status. Read-only for monitoring payment recovery."""

    serializers = {"default": DunningAttemptSerializer}
    permissions = {"default": [IsAPIKeyAuthenticated]}

    def get_queryset(self):
        return DunningAttempt.objects.filter(organization=self.request.organization)


class EntitlementViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View feature entitlements granted to customers based on their subscriptions. Read-only for access control verification."""

    serializers = {"default": EntitlementSerializer}
    permissions = {"default": [IsAPIKeyAuthenticated]}

    def get_queryset(self):
        return Entitlement.objects.filter(organization=self.request.organization)


class WebhookEndpointViewSet(
    ViewSetHelperMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Manage webhook endpoints for receiving event notifications. Supports create, list, retrieve, and delete."""

    serializers = {"default": WebhookEndpointSerializer}
    permissions = {"default": [IsAPIKeyAuthenticated]}

    def get_queryset(self):
        return webhook_endpoints_for_organization(self.request.organization)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service = WebhookDispatchService(
            organization=request.organization, actor=getattr(request, "user", None)
        )
        endpoint = service.register_endpoint(**serializer.validated_data)
        return Response(
            self.get_serializer(endpoint).data, status=status.HTTP_201_CREATED
        )

    def destroy(self, request, *args, **kwargs):
        endpoint = self.get_object()
        service = WebhookDispatchService(
            organization=request.organization, actor=getattr(request, "user", None)
        )
        service.remove_endpoint(endpoint)
        return Response(status=status.HTTP_204_NO_CONTENT)


class WebhookEventViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View webhook event delivery history. Read-only with retry action for failed deliveries."""

    permissions = {"default": [IsAPIKeyAuthenticated]}
    serializers = {"default": WebhookEventSerializer}

    def get_queryset(self):
        return webhook_events_for_organization(self.request.organization)

    @action(detail=True, methods=["post"], url_path="retry")
    def retry(self, request, *args, **kwargs):
        """Retry delivery of a failed webhook event. Increments attempt count and sets status to pending."""
        event = self.get_object()
        event.status = WebhookEvent.Status.PENDING
        event.attempt_count += 1
        event.save(update_fields=["status", "attempt_count"])
        return Response(self.get_serializer(event).data)


class CouponViewSet(OrgScopedModelViewSet):
    """Manage discount coupons for promotional pricing. Supports CRUD and redeem operations."""

    serializers = {"default": CouponSerializer}
    service_class = CouponService

    def get_queryset(self):
        return Coupon.objects.filter(organization=self.request.organization)

    @action(detail=True, methods=["post"], url_path="redeem")
    def redeem(self, request, *args, **kwargs):
        """Redeem a coupon. Validates active status, expiry, and redemption limit before applying."""
        coupon = self.get_object()
        coupon = self.get_service().redeem(coupon)
        return Response(self.get_serializer(coupon).data)


class AuditLogViewSet(ViewSetHelperMixin, viewsets.ReadOnlyModelViewSet):
    """View audit log trail of all state changes. Read-only for compliance and debugging."""

    permissions = {"default": [IsAPIKeyAuthenticated]}
    serializers = {"default": AuditLogSerializer}

    def get_queryset(self):
        from src.payment_gateway.subscription_engine.models import AuditLog

        return AuditLog.objects.filter(organization=self.request.organization)


class WhoAmIViewSet(ViewSetHelperMixin, viewsets.GenericViewSet):
    """Return details about the authenticated API key and its organization.

    Merchants can use this endpoint to test that an API key is working and to
    confirm which organization and environment the key belongs to.
    """

    authentication_classes = []
    serializers = {"default": WhoAmISerializer}
    permissions = {"default": [IsAPIKeyAuthenticated]}

    @extend_schema(tags=["developer_api"], responses={200: WhoAmISerializer})
    def list(self, request, *args, **kwargs):
        """Return details about the authenticated API key and its organization."""
        api_key = getattr(request, "api_key", None)
        organization = getattr(request, "organization", None)
        serializer = WhoAmISerializer(
            {"api_key": api_key, "organization": organization}
        )
        return Response(serializer.data)
