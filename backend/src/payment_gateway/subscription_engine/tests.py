from __future__ import annotations

from datetime import timedelta
from unittest.mock import MagicMock, patch

from django.core.exceptions import ValidationError
from django.test import TestCase
from django.utils import timezone

from src.organizations.models import Organization
from src.organizations.services import OrganizationService
from src.payment_gateway.subscription_engine.models import (
    Customer,
    DunningAttempt,
    Invoice,
    PaymentMethod,
    Plan,
    Subscription,
    WebhookEndpoint,
    WebhookEvent,
)
from src.payment_gateway.subscription_engine.integrations.checkout import CheckoutIntegration
from src.payment_gateway.subscription_engine.services import (
    CustomerService,
    PaymentMethodService,
    PlanService,
    SettlementService,
    SubscriptionService,
)
from src.payment_gateway.subscription_engine.tasks import (
    dispatch_webhooks,
    execute_dunning,
    expire_incomplete_subscriptions,
    renew_subscriptions,
)
from src.users.models import OnboardingStatus, User


class SubscriptionEngineBaseTestCase(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username="owner",
            email="owner@example.com",
            password="StrongPass123!",
        )
        self.owner.onboarding_status = OnboardingStatus.COMPLETED
        self.owner.save(update_fields=["onboarding_status"])

        self.organization = OrganizationService(actor=self.owner).create(
            name="Acme Ltd",
            slug="acme-ltd",
            allowed_ips=["10.0.0.0/8"],
            settings={"retry_delays_days": [0, 3, 5, 7]},
        )

        self.customer = CustomerService(organization=self.organization).create(
            external_id="cust-1",
            email="customer@example.com",
            name="Test Customer",
        )

        checkout_patcher = patch.object(
            CheckoutIntegration,
            "create_checkout_order",
            return_value={
                "code": "00",
                "description": "Success",
                "data": {
                    "checkoutLink": "https://checkout.nomba.com/test",
                    "orderReference": "test-order-ref",
                },
            },
        )
        checkout_patcher.start()
        self.addCleanup(checkout_patcher.stop)

        settlement_patcher = patch.object(
            SettlementService,
            "settle",
            return_value={"code": "00", "description": "Success"},
        )
        settlement_patcher.start()
        self.addCleanup(settlement_patcher.stop)

        self.plan = PlanService(organization=self.organization).create(
            name="Pro Monthly",
            amount=10000,  # NGN 100.00
            interval=Plan.Interval.MONTHLY,
            interval_count=1,
            trial_period_days=0,
        )

        self.payment_method = PaymentMethodService(organization=self.organization).attach(
            customer=self.customer,
            type=PaymentMethod.MethodType.MANDATE,
            nomba_token="mandate-token",
            metadata={"mandate_id": "MANDATE-123"},
        )

    def _create_active_subscription(self, *, days_until_due: int = 0):
        """Create a subscription that is due for renewal now (or in N days)."""
        now = timezone.now()
        period_end = now + timedelta(days=days_until_due)
        # Create without payment method to avoid the synchronous initial charge.
        subscription = SubscriptionService(organization=self.organization).create(
            customer=self.customer,
            plan=self.plan,
        )
        subscription.payment_method = self.payment_method
        subscription.status = Subscription.Status.ACTIVE
        subscription.current_period_start = now - timedelta(days=30)
        subscription.current_period_end = period_end
        subscription.save(update_fields=["payment_method", "status", "current_period_start", "current_period_end"])
        return subscription


class RenewSubscriptionsTaskTests(SubscriptionEngineBaseTestCase):
    @patch("src.payment_gateway.subscription_engine.tasks.MandatesIntegration")
    def test_renewal_succeeds_and_advances_period(self, mock_integration_class):
        mock_integration = MagicMock()
        mock_integration.debit_mandate.return_value = {
            "code": "00",
            "description": "Success",
            "data": {"mandateId": "MANDATE-123"},
        }
        mock_integration_class.return_value = mock_integration

        subscription = self._create_active_subscription(days_until_due=0)
        old_period_end = subscription.current_period_end

        result = renew_subscriptions.run()

        self.assertEqual(result["processed"], 1)
        self.assertEqual(result["succeeded"], 1)

        subscription.refresh_from_db()
        self.assertEqual(subscription.status, Subscription.Status.ACTIVE)
        self.assertGreater(subscription.current_period_end, old_period_end)
        self.assertTrue(
            Subscription.objects.filter(
                pk=subscription.pk,
                invoices__status=Invoice.Status.PAID,
            ).exists()
        )

    @patch("src.payment_gateway.subscription_engine.tasks.MandatesIntegration")
    def test_renewal_failure_transitions_to_past_due_and_schedules_dunning(self, mock_integration_class):
        mock_integration = MagicMock()
        mock_integration.debit_mandate.return_value = {
            "code": "51",
            "description": "Insufficient funds",
        }
        mock_integration_class.return_value = mock_integration

        subscription = self._create_active_subscription(days_until_due=0)

        result = renew_subscriptions.run()

        self.assertEqual(result["processed"], 1)
        self.assertEqual(result["failed"], 1)

        subscription.refresh_from_db()
        self.assertEqual(subscription.status, Subscription.Status.PAST_DUE)
        self.assertTrue(
            DunningAttempt.objects.filter(
                subscription=subscription,
                status=DunningAttempt.Status.PENDING,
                attempt_number=1,
            ).exists()
        )


class ExecuteDunningTaskTests(SubscriptionEngineBaseTestCase):
    def _create_past_due_subscription(self):
        # Create without payment method to avoid the synchronous initial charge.
        subscription = SubscriptionService(organization=self.organization).create(
            customer=self.customer,
            plan=self.plan,
        )
        subscription.payment_method = self.payment_method
        subscription.current_period_start = timezone.now() - timedelta(days=30)
        subscription.current_period_end = timezone.now()
        # Transition through allowed states: incomplete -> active -> past_due.
        subscription.status = Subscription.Status.ACTIVE
        subscription.save(update_fields=["payment_method", "status", "current_period_start", "current_period_end"])
        subscription.status = Subscription.Status.PAST_DUE
        subscription.save(update_fields=["status"])

        invoice = Invoice.objects.create(
            organization=self.organization,
            subscription=subscription,
            customer=self.customer,
            amount_due=self.plan.amount,
            due_date=timezone.now(),
            period_start=subscription.current_period_start,
            period_end=subscription.current_period_end,
            status=Invoice.Status.OPEN,
        )
        dunning = DunningAttempt.objects.create(
            organization=self.organization,
            invoice=invoice,
            subscription=subscription,
            attempt_number=1,
            scheduled_at=timezone.now(),
            status=DunningAttempt.Status.PENDING,
        )
        return subscription, invoice, dunning

    @patch("src.payment_gateway.subscription_engine.tasks.MandatesIntegration")
    def test_dunning_recovery_succeeds(self, mock_integration_class):
        mock_integration = MagicMock()
        mock_integration.debit_mandate.return_value = {
            "code": "00",
            "description": "Success",
            "data": {"mandateId": "MANDATE-123"},
        }
        mock_integration_class.return_value = mock_integration

        subscription, invoice, dunning = self._create_past_due_subscription()

        result = execute_dunning.run()

        self.assertEqual(result["processed"], 1)
        self.assertEqual(result["succeeded"], 1)

        subscription.refresh_from_db()
        invoice.refresh_from_db()
        dunning.refresh_from_db()

        self.assertEqual(subscription.status, Subscription.Status.ACTIVE)
        self.assertEqual(invoice.status, Invoice.Status.PAID)
        self.assertEqual(dunning.status, DunningAttempt.Status.SUCCEEDED)

    @patch("src.payment_gateway.subscription_engine.tasks.MandatesIntegration")
    def test_dunning_failure_schedules_next_attempt(self, mock_integration_class):
        mock_integration = MagicMock()
        mock_integration.debit_mandate.return_value = {
            "code": "51",
            "description": "Insufficient funds",
        }
        mock_integration_class.return_value = mock_integration

        subscription, invoice, dunning = self._create_past_due_subscription()

        result = execute_dunning.run()

        self.assertEqual(result["processed"], 1)
        self.assertEqual(result["failed"], 1)

        dunning.refresh_from_db()
        subscription.refresh_from_db()

        self.assertEqual(dunning.status, DunningAttempt.Status.FAILED)
        self.assertTrue(
            DunningAttempt.objects.filter(
                subscription=subscription,
                attempt_number=2,
                status=DunningAttempt.Status.PENDING,
            ).exists()
        )

    @patch("src.payment_gateway.subscription_engine.tasks.MandatesIntegration")
    def test_dunning_exhaustion_moves_to_unpaid(self, mock_integration_class):
        mock_integration = MagicMock()
        mock_integration.debit_mandate.return_value = {
            "code": "51",
            "description": "Insufficient funds",
        }
        mock_integration_class.return_value = mock_integration

        subscription, invoice, dunning = self._create_past_due_subscription()
        # Seed attempts 1-3 already failed; attempt 4 is the last configured retry.
        DunningAttempt.objects.create(
            organization=self.organization,
            invoice=invoice,
            subscription=subscription,
            attempt_number=1,
            scheduled_at=timezone.now() - timedelta(days=7),
            attempted_at=timezone.now() - timedelta(days=7),
            status=DunningAttempt.Status.FAILED,
        )
        DunningAttempt.objects.create(
            organization=self.organization,
            invoice=invoice,
            subscription=subscription,
            attempt_number=2,
            scheduled_at=timezone.now() - timedelta(days=5),
            attempted_at=timezone.now() - timedelta(days=5),
            status=DunningAttempt.Status.FAILED,
        )
        DunningAttempt.objects.create(
            organization=self.organization,
            invoice=invoice,
            subscription=subscription,
            attempt_number=3,
            scheduled_at=timezone.now() - timedelta(days=3),
            attempted_at=timezone.now() - timedelta(days=3),
            status=DunningAttempt.Status.FAILED,
        )
        dunning.attempt_number = 4
        dunning.save(update_fields=["attempt_number"])

        result = execute_dunning.run()

        self.assertEqual(result["processed"], 1)
        self.assertEqual(result["failed"], 1)

        subscription.refresh_from_db()
        self.assertEqual(subscription.status, Subscription.Status.UNPAID)


class DispatchWebhooksTaskTests(SubscriptionEngineBaseTestCase):
    def test_webhook_delivered_on_2xx_response(self):
        endpoint = WebhookEndpoint.objects.create(
            organization=self.organization,
            url="https://example.com/webhooks",
            secret="whsec_test",
            is_active=True,
        )
        event = WebhookEvent.objects.create(
            organization=self.organization,
            event_type="customer.created",
            payload={"customer_id": "cus_123"},
            endpoint_url=endpoint.url,
            status=WebhookEvent.Status.PENDING,
        )

        with patch("src.payment_gateway.subscription_engine.tasks.requests.post") as mock_post:
            mock_response = MagicMock()
            mock_response.status_code = 200
            mock_post.return_value = mock_response

            result = dispatch_webhooks.run()

        self.assertEqual(result["delivered"], 1)
        event.refresh_from_db()
        self.assertEqual(event.status, WebhookEvent.Status.DELIVERED)
        self.assertIsNotNone(event.delivered_at)
        self.assertTrue(event.signature.startswith("t="))

    def test_webhook_failed_queues_retry(self):
        endpoint = WebhookEndpoint.objects.create(
            organization=self.organization,
            url="https://example.com/webhooks",
            secret="whsec_test",
            is_active=True,
        )
        event = WebhookEvent.objects.create(
            organization=self.organization,
            event_type="customer.created",
            payload={"customer_id": "cus_123"},
            endpoint_url=endpoint.url,
            status=WebhookEvent.Status.PENDING,
        )

        with patch("src.payment_gateway.subscription_engine.tasks.requests.post") as mock_post:
            mock_response = MagicMock()
            mock_response.status_code = 500
            mock_post.return_value = mock_response

            result = dispatch_webhooks.run()

        self.assertEqual(result["retried"], 1)
        event.refresh_from_db()
        self.assertEqual(event.status, WebhookEvent.Status.FAILED)
        self.assertEqual(event.attempt_count, 1)
        self.assertIsNotNone(event.next_retry_at)


class ExpireIncompleteSubscriptionsTaskTests(SubscriptionEngineBaseTestCase):
    def test_incomplete_subscription_expires_after_23_hours(self):
        # Create without payment method to stay in incomplete.
        subscription = SubscriptionService(organization=self.organization).create(
            customer=self.customer,
            plan=self.plan,
        )
        # Force created_at back more than 23 hours.
        Subscription.objects.filter(pk=subscription.pk).update(
            created_at=timezone.now() - timedelta(hours=24)
        )

        result = expire_incomplete_subscriptions.run()

        self.assertEqual(result["expired"], 1)
        subscription.refresh_from_db()
        self.assertEqual(subscription.status, Subscription.Status.INCOMPLETE_EXPIRED)


class ProrationServiceTests(SubscriptionEngineBaseTestCase):
    def test_upgrade_proration_amount_is_positive(self):
        subscription = self._create_active_subscription(days_until_due=15)
        expensive_plan = PlanService(organization=self.organization).create(
            name="Enterprise Monthly",
            amount=20000,
            interval=Plan.Interval.MONTHLY,
            interval_count=1,
        )
        from src.payment_gateway.subscription_engine.services import ProrationService

        proration = ProrationService(organization=self.organization).calculate(
            subscription=subscription,
            new_plan=expensive_plan,
        )

        self.assertGreater(proration["proration_amount"], 0)
        self.assertEqual(proration["proration_amount"], proration["charge"] - proration["credit"])

    def test_downgrade_proration_amount_is_negative(self):
        subscription = self._create_active_subscription(days_until_due=15)
        cheap_plan = PlanService(organization=self.organization).create(
            name="Basic Monthly",
            amount=5000,
            interval=Plan.Interval.MONTHLY,
            interval_count=1,
        )
        from src.payment_gateway.subscription_engine.services import ProrationService

        proration = ProrationService(organization=self.organization).calculate(
            subscription=subscription,
            new_plan=cheap_plan,
        )

        self.assertLess(proration["proration_amount"], 0)


class ChangePlanTests(SubscriptionEngineBaseTestCase):
    @patch("src.payment_gateway.subscription_engine.services.PaymentService.debit_mandate")
    def test_immediate_upgrade_creates_proration_invoice(self, mock_debit):
        mock_debit.return_value = {"code": "00", "description": "Success", "data": {"mandateId": "MANDATE-123"}}
        subscription = self._create_active_subscription(days_until_due=15)
        expensive_plan = PlanService(organization=self.organization).create(
            name="Enterprise Monthly",
            amount=20000,
            interval=Plan.Interval.MONTHLY,
            interval_count=1,
        )

        updated = SubscriptionService(organization=self.organization).change_plan(
            subscription,
            plan=expensive_plan,
            proration_mode="immediate",
        )

        self.assertEqual(updated.plan_id, expensive_plan.pk)
        self.assertTrue(
            Invoice.objects.filter(
                subscription=updated,
                proration_amount__gt=0,
            ).exists()
        )

    def test_next_cycle_mode_stores_pending_proration(self):
        subscription = self._create_active_subscription(days_until_due=15)
        expensive_plan = PlanService(organization=self.organization).create(
            name="Enterprise Monthly",
            amount=20000,
            interval=Plan.Interval.MONTHLY,
            interval_count=1,
        )

        updated = SubscriptionService(organization=self.organization).change_plan(
            subscription,
            plan=expensive_plan,
            proration_mode="next_cycle",
        )

        self.assertEqual(updated.plan_id, expensive_plan.pk)
        self.assertIn("pending_proration", updated.metadata)
        self.assertGreater(updated.metadata["pending_proration"], 0)
        self.assertFalse(
            Invoice.objects.filter(
                subscription=updated,
                proration_amount__gt=0,
            ).exists()
        )

    def test_none_mode_has_no_proration(self):
        subscription = self._create_active_subscription(days_until_due=15)
        expensive_plan = PlanService(organization=self.organization).create(
            name="Enterprise Monthly",
            amount=20000,
            interval=Plan.Interval.MONTHLY,
            interval_count=1,
        )

        updated = SubscriptionService(organization=self.organization).change_plan(
            subscription,
            plan=expensive_plan,
            proration_mode="none",
        )

        self.assertEqual(updated.plan_id, expensive_plan.pk)
        self.assertFalse(
            Invoice.objects.filter(
                subscription=updated,
                proration_amount__gt=0,
            ).exists()
        )


class SubscriptionStateMachineTests(SubscriptionEngineBaseTestCase):
    def test_allowed_transitions_succeed(self):
        subscription = SubscriptionService(organization=self.organization).create(
            customer=self.customer,
            plan=self.plan,
        )
        # incomplete -> active
        subscription.status = Subscription.Status.ACTIVE
        subscription.save(update_fields=["status"])
        # active -> past_due
        subscription.status = Subscription.Status.PAST_DUE
        subscription.save(update_fields=["status"])
        # past_due -> unpaid
        subscription.status = Subscription.Status.UNPAID
        subscription.save(update_fields=["status"])
        # unpaid -> active
        subscription.status = Subscription.Status.ACTIVE
        subscription.save(update_fields=["status"])
        # active -> canceled
        subscription.status = Subscription.Status.CANCELED
        subscription.save(update_fields=["status"])

    def test_disallowed_transition_raises_validation_error(self):
        subscription = SubscriptionService(organization=self.organization).create(
            customer=self.customer,
            plan=self.plan,
        )
        subscription.status = Subscription.Status.ACTIVE
        subscription.save(update_fields=["status"])

        subscription.status = Subscription.Status.INCOMPLETE_EXPIRED
        with self.assertRaises(ValidationError):
            subscription.save(update_fields=["status"])

    def test_canceled_subscription_cannot_reactivate_via_model(self):
        subscription = SubscriptionService(organization=self.organization).create(
            customer=self.customer,
            plan=self.plan,
        )
        subscription.status = Subscription.Status.ACTIVE
        subscription.save(update_fields=["status"])
        subscription.status = Subscription.Status.CANCELED
        subscription.save(update_fields=["status"])

        subscription.status = Subscription.Status.ACTIVE
        with self.assertRaises(ValidationError):
            subscription.save(update_fields=["status"])
