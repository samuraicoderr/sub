from __future__ import annotations

from rest_framework.permissions import BasePermission

from src.organizations.models import OrganizationMembership


class CanManageSettlementBank(BasePermission):
    """Allow settlement-bank write operations based on org settings and role.

    Rules:
      - API creation must be enabled via `allow_settlement_bank_api_creation`.
      - If the caller is not an owner/admin, `allow_non_admin_settlement_bank_creation`
        must also be enabled.
    """

    message = "Settlement bank creation is not enabled for this organization."

    def has_permission(self, request, view):
        organization = getattr(request, "organization", None)
        if not organization:
            return False

        settings = organization.settlement_settings_dict
        if not settings.get("allow_settlement_bank_api_creation", False):
            return False

        user = request.user
        if getattr(user, "is_superuser", False):
            return True

        membership = OrganizationMembership.objects.filter(
            organization=organization, user=user
        ).first()
        if membership is None:
            return False

        if membership.role in {
            OrganizationMembership.Role.OWNER,
            OrganizationMembership.Role.ADMIN,
        }:
            return True

        return settings.get("allow_non_admin_settlement_bank_creation", False)
