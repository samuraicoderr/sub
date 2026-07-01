from __future__ import annotations

import ipaddress
import secrets
from typing import Iterable

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.db import models
from django.utils import timezone

from src.lib.utils.uuid7 import uuid7


class Organization(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    is_active = models.BooleanField(default=True)
    webhook_secret = models.CharField(max_length=255, blank=True, default="")
    nomba_account_id = models.UUIDField(null=True, blank=True)
    nomba_client_id = models.CharField(max_length=255, blank=True, default="")
    nomba_client_secret = models.CharField(max_length=255, blank=True, default="")
    allowed_ips = models.JSONField(default=list, blank=True)
    settings = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name

    def ip_is_allowed(self, ip_address: str | None) -> bool:
        if not self.allowed_ips:
            return True
        if not ip_address:
            return False
        try:
            ip = ipaddress.ip_address(ip_address)
        except ValueError:
            return False
        for rule in self.allowed_ips:
            try:
                network = ipaddress.ip_network(rule, strict=False)
            except ValueError:
                if rule == ip_address:
                    return True
                continue
            if ip in network:
                return True
        return False


class OrganizationMembership(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner", "Owner"
        ADMIN = "admin", "Admin"
        DEVELOPER = "developer", "Developer"
        BILLING_MANAGER = "billing_manager", "Billing Manager"
        VIEWER = "viewer", "Viewer"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="organization_memberships")
    role = models.CharField(max_length=32, choices=Role.choices, default=Role.VIEWER)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("organization", "user")]
        ordering = ["organization__name", "user__email"]

    def __str__(self) -> str:
        return f"{self.user_id} @ {self.organization_id} ({self.role})"


class OrganizationAPIKey(models.Model):
    class Environment(models.TextChoices):
        LIVE = "live", "Live"
        SANDBOX = "sandbox", "Sandbox"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name="api_keys")
    name = models.CharField(max_length=255)
    environment = models.CharField(max_length=16, choices=Environment.choices)
    key_prefix = models.CharField(max_length=32, db_index=True)
    key_hash = models.CharField(max_length=255)
    last4 = models.CharField(max_length=4)
    is_active = models.BooleanField(default=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "environment"]),
            models.Index(fields=["organization", "is_active"]),
        ]

    def __str__(self) -> str:
        return f"{self.organization_id}:{self.environment}:{self.name}"

    @classmethod
    def generate_raw_key(cls, environment: str) -> str:
        suffix = secrets.token_urlsafe(32).replace("-", "").replace("_", "")
        return f"sk_{environment}_{suffix}"

    @classmethod
    def create_key(
        cls,
        *,
        organization: Organization,
        name: str,
        environment: str,
    ) -> tuple["OrganizationAPIKey", str]:
        raw_key = cls.generate_raw_key(environment)
        key = cls.objects.create(
            organization=organization,
            name=name,
            environment=environment,
            key_prefix=raw_key[:16],
            key_hash=make_password(raw_key),
            last4=raw_key[-4:],
        )
        return key, raw_key

    def verify(self, raw_key: str) -> bool:
        return check_password(raw_key, self.key_hash)

    def revoke(self) -> None:
        self.is_active = False
        self.revoked_at = timezone.now()
        self.save(update_fields=["is_active", "revoked_at"])


def resolve_api_key(raw_key: str) -> OrganizationAPIKey | None:
    if not raw_key:
        return None
    prefix = raw_key[:16]
    candidates = OrganizationAPIKey.objects.select_related("organization").filter(
        key_prefix=prefix,
        is_active=True,
    )
    for candidate in candidates:
        if candidate.verify(raw_key):
            return candidate
    return None


def ip_allowed(ip_address: str | None, allowlist: Iterable[str]) -> bool:
    if not allowlist:
        return True
    if not ip_address:
        return False
    try:
        ip = ipaddress.ip_address(ip_address)
    except ValueError:
        return False
    for rule in allowlist:
        try:
            network = ipaddress.ip_network(rule, strict=False)
        except ValueError:
            if rule == ip_address:
                return True
            continue
        if ip in network:
            return True
    return False
