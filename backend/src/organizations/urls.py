from rest_framework.routers import DefaultRouter

from src.organizations.views import (
    OrganizationAPIKeyViewSet,
    OrganizationInvitationViewSet,
    OrganizationMembershipViewSet,
    OrganizationViewSet,
)

app_name = "organizations"

organizations_router = DefaultRouter()
organizations_router.register(r"organizations", OrganizationViewSet, basename="organizations")
organizations_router.register(r"organization-memberships", OrganizationMembershipViewSet, basename="organization-memberships")
organizations_router.register(r"organization-invitations", OrganizationInvitationViewSet, basename="organization-invitations")
organizations_router.register(r"organization-api-keys", OrganizationAPIKeyViewSet, basename="organization-api-keys")

