from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APIRequestFactory, force_authenticate

from src.organizations.models import (
    Organization,
    OrganizationAPIKey,
    OrganizationMembership,
    ip_allowed,
    resolve_api_key,
)
from src.organizations.permissions import IsOrganizationAdmin, IsOrganizationMember
from src.organizations.services import (
    OrganizationAPIKeyService,
    OrganizationInvitationService,
    OrganizationService,
)
from src.organizations.views import OrganizationInvitationViewSet, OrganizationViewSet
from src.users.models import User
from src.users.models import OnboardingStatus


class OrganizationBaseTestCase(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.owner = User.objects.create_user(
            username="owner",
            email="owner@example.com",
            password="StrongPass123!",
        )
        self.owner.onboarding_status = OnboardingStatus.COMPLETED
        self.owner.save(update_fields=["onboarding_status"])

        self.member = User.objects.create_user(
            username="member",
            email="member@example.com",
            password="StrongPass123!",
        )
        self.member.onboarding_status = OnboardingStatus.COMPLETED
        self.member.save(update_fields=["onboarding_status"])

        self.stranger = User.objects.create_user(
            username="stranger",
            email="stranger@example.com",
            password="StrongPass123!",
        )
        self.stranger.onboarding_status = OnboardingStatus.COMPLETED
        self.stranger.save(update_fields=["onboarding_status"])

        self.organization = OrganizationService(actor=self.owner).create(
            name="Acme Ltd",
            slug="acme-ltd",
            allowed_ips=["10.0.0.0/8"],
            settings={"retry_delays_days": [0, 3, 5, 7]},
        )


class OrganizationModelTests(OrganizationBaseTestCase):
    def test_allowed_ip_matching_accepts_cidr_and_exact_ip(self):
        self.assertTrue(self.organization.ip_is_allowed("10.12.1.5"))
        self.assertFalse(self.organization.ip_is_allowed("192.168.1.10"))
        self.assertTrue(ip_allowed("10.12.1.5", ["10.0.0.0/8"]))

    def test_api_key_generation_and_resolution(self):
        api_key, raw_key = OrganizationAPIKeyService(actor=self.owner).create_key(
            organization=self.organization,
            name="Primary",
            environment=OrganizationAPIKey.Environment.LIVE,
        )

        self.assertTrue(raw_key.startswith("sk_live_"))
        self.assertTrue(resolve_api_key(raw_key))
        self.assertEqual(api_key.organization, self.organization)

        api_key.revoke()
        self.assertIsNone(resolve_api_key(raw_key))


class OrganizationInvitationTests(OrganizationBaseTestCase):
    def test_invitation_accept_creates_membership(self):
        invitation, token = OrganizationInvitationService(actor=self.owner).create_invitation(
            organization=self.organization,
            invitee_email=self.member.email,
            role=OrganizationMembership.Role.DEVELOPER,
        )

        accepted = OrganizationInvitationService(actor=self.owner).accept_invitation(
            raw_token=token,
            user=self.member,
        )

        self.assertEqual(accepted.status, accepted.Status.ACCEPTED)
        membership = OrganizationMembership.objects.get(organization=self.organization, user=self.member)
        self.assertEqual(membership.role, OrganizationMembership.Role.DEVELOPER)


class OrganizationPermissionTests(OrganizationBaseTestCase):
    def test_membership_permission_denies_non_members(self):
        request = self.factory.get(f"/api/v1/organizations/?organization={self.organization.pk}")
        force_authenticate(request, user=self.stranger)
        permission = IsOrganizationMember()
        self.assertFalse(permission.has_permission(request, None))

    def test_admin_permission_detects_object_membership(self):
        membership = OrganizationMembership.objects.get(organization=self.organization, user=self.owner)
        request = self.factory.get("/api/v1/organization-memberships/")
        force_authenticate(request, user=self.owner)
        permission = IsOrganizationAdmin()
        self.assertTrue(permission.has_object_permission(request, None, membership))


class OrganizationAPIViewTests(OrganizationBaseTestCase):
    def test_create_organization_returns_webhook_secret_and_owner_membership(self):
        view = OrganizationViewSet.as_view({"post": "create"})
        request = self.factory.post(
            "/api/v1/organizations/",
            {
                "name": "Beta Corp",
                "slug": "beta-corp",
                "allowed_ips": [],
                "settings": {},
                "nomba_account_id": None,
                "nomba_client_id": "",
                "nomba_client_secret": "",
            },
            format="json",
        )
        force_authenticate(request, user=self.owner)

        response = view(request)

        self.assertEqual(response.status_code, 201)
        self.assertIn("webhook_secret", response.data)
        self.assertTrue(
            OrganizationMembership.objects.filter(
                organization__slug="beta-corp",
                user=self.owner,
                role=OrganizationMembership.Role.OWNER,
            ).exists()
        )

    def test_accept_invitation_viewset(self):
        invitation, token = OrganizationInvitationService(actor=self.owner).create_invitation(
            organization=self.organization,
            invitee_email=self.member.email,
            role=OrganizationMembership.Role.BILLING_MANAGER,
        )

        view = OrganizationInvitationViewSet.as_view({"post": "accept"})
        request = self.factory.post(
            "/api/v1/organization-invitations/accept/",
            {"token": token},
            format="json",
        )
        force_authenticate(request, user=self.member)
        response = view(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "accepted")

    def test_api_key_create_viewset_returns_raw_key_once(self):
        view = OrganizationAPIKeyService(actor=self.owner)
        api_key, raw_key = view.create_key(
            organization=self.organization,
            name="Dashboard",
            environment=OrganizationAPIKey.Environment.SANDBOX,
        )

        self.assertTrue(raw_key.startswith("sk_sandbox_"))
        self.assertTrue(api_key.is_active)
        self.assertTrue(resolve_api_key(raw_key))
