from __future__ import annotations

from src.organizations.models import (
    Organization,
    OrganizationAPIKey,
    OrganizationInvitation,
    OrganizationMembership,
)


def organizations_for_user(user):
    if not getattr(user, "is_authenticated", False):
        return Organization.objects.none()
    return Organization.objects.filter(memberships__user=user).distinct()


def memberships_for_organization(organization: Organization):
    return OrganizationMembership.objects.select_related("organization", "user").filter(organization=organization)


def memberships_for_user(user):
    if not getattr(user, "is_authenticated", False):
        return OrganizationMembership.objects.none()
    return OrganizationMembership.objects.select_related("organization", "user").filter(user=user)


def invitations_for_organization(organization: Organization):
    return OrganizationInvitation.objects.select_related("organization", "invited_by", "accepted_by").filter(organization=organization)


def api_keys_for_organization(organization: Organization):
    return OrganizationAPIKey.objects.select_related("organization").filter(organization=organization)

