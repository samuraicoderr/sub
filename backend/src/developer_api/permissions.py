from __future__ import annotations

from ipaddress import ip_address

from rest_framework.permissions import BasePermission

from src.organizations.models import ip_allowed, resolve_api_key


class CanCreateSettlementBank(BasePermission):
    """Allow settlement-bank write operations only when the org enables them.

    For the developer_api surface the caller is an API key, so we only check
    the `allow_settlement_bank_api_creation` toggle. The dashboard surface
    should enforce the non-admin variant separately via request.user membership.
    """

    message = "Settlement bank creation is not enabled for this organization."

    def has_permission(self, request, view):
        organization = getattr(request, "organization", None)
        if not organization:
            return False
        return organization.settlement_settings_dict.get(
            "allow_settlement_bank_api_creation", False
        )


class IsAPIKeyAuthenticated(BasePermission):
    message = "A valid API key is required."

    def has_permission(self, request, view):
        raw_key = self._extract_key(request)
        if not raw_key:
            return False
        api_key = resolve_api_key(raw_key)
        if not api_key or not api_key.is_active:
            return False
        if not api_key.organization.is_active:
            return False
        if not ip_allowed(self._client_ip(request), api_key.organization.allowed_ips):
            return False
        request.organization = api_key.organization
        request.api_key_environment = api_key.environment
        request.api_key = api_key
        return True

    def _extract_key(self, request) -> str | None:
        header = request.META.get("HTTP_AUTHORIZATION", "")
        if not header.startswith("Bearer "):
            return None
        return header.removeprefix("Bearer ").strip() or None

    def _client_ip(self, request) -> str | None:
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.META.get("REMOTE_ADDR")
