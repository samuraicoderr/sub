from __future__ import annotations

from django.shortcuts import get_object_or_404
from rest_framework.permissions import BasePermission

from src.organizations.models import Organization, OrganizationMembership


def _resolve_organization_from_request(request):
    org_id = request.query_params.get("organization") or request.data.get("organization")
    if org_id:
        return get_object_or_404(Organization, pk=org_id)
    return getattr(request, "organization", None)


class OrganizationRolePermission(BasePermission):
    required_roles: set[str] | None = None

    def has_permission(self, request, view):
        if not getattr(request.user, "is_authenticated", False):
            return False
        if getattr(request.user, "is_superuser", False):
            return True

        organization = _resolve_organization_from_request(request)
        if organization is None:
            return True

        membership = OrganizationMembership.objects.filter(organization=organization, user=request.user).first()
        if membership is None:
            return False
        if self.required_roles and membership.role not in self.required_roles:
            return False
        request.organization = organization
        return True

    def has_object_permission(self, request, view, obj):
        organization = getattr(obj, "organization", obj)
        if organization is None:
            return False
        if getattr(request.user, "is_superuser", False):
            return True
        membership = OrganizationMembership.objects.filter(organization=organization, user=request.user).first()
        if membership is None:
            return False
        if self.required_roles and membership.role not in self.required_roles:
            return False
        return True


class IsOrganizationMember(OrganizationRolePermission):
    required_roles = None


class IsOrganizationAdmin(OrganizationRolePermission):
    required_roles = {OrganizationMembership.Role.OWNER, OrganizationMembership.Role.ADMIN}


class IsOrganizationOwner(OrganizationRolePermission):
    required_roles = {OrganizationMembership.Role.OWNER}

