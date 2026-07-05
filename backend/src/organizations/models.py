from __future__ import annotations

import ipaddress
import secrets
from datetime import timedelta
from typing import Iterable

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from src.lib.utils.uuid7 import uuid7


class Organization(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True)
    is_active = models.BooleanField(default=True)
    webhook_secret = models.CharField(max_length=255, blank=True, default="")
    allowed_ips = models.JSONField(default=list, blank=True)
    settlement_settings = models.JSONField(default=dict, blank=True)
    settings = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return self.name

    def clean(self):
        super().clean()
        if self.slug:
            self.slug = self.slug.strip().lower()
        self.allowed_ips = self._normalize_allowed_ips(self.allowed_ips)

    @staticmethod
    def _normalize_allowed_ips(allowlist: Iterable[str] | None) -> list[str]:
        normalized: list[str] = []
        if not allowlist:
            return normalized
        for rule in allowlist:
            if rule is None:
                continue
            value = str(rule).strip()
            if not value:
                continue
            try:
                network = ipaddress.ip_network(value, strict=False)
                normalized.append(str(network))
            except ValueError:
                try:
                    ipaddress.ip_address(value)
                except ValueError as exc:
                    raise ValidationError(
                        {"allowed_ips": f"Invalid IP or network: {value}"}
                    ) from exc
                normalized.append(value)
        return normalized

    def save(self, *args, **kwargs):
        if not self.webhook_secret:
            self.webhook_secret = secrets.token_urlsafe(32)
        self.full_clean()
        return super().save(*args, **kwargs)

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

    @property
    def retry_settings(self) -> dict:
        settings_dict = self.settings or {}
        return {
            "retry_delays_days": settings_dict.get("retry_delays_days", [0, 3, 5, 7]),
            "final_status": settings_dict.get("final_status", "unpaid"),
        }

    @property
    def settlement_settings_dict(self) -> dict:
        settings_dict = self.settlement_settings or {}
        return {
            "allow_settlement_bank_api_creation": settings_dict.get(
                "allow_settlement_bank_api_creation", False
            ),
            "allow_non_admin_settlement_bank_creation": settings_dict.get(
                "allow_non_admin_settlement_bank_creation", False
            ),
        }

    def rotate_webhook_secret(self) -> str:
        self.webhook_secret = secrets.token_urlsafe(32)
        self.save(update_fields=["webhook_secret", "updated_at"])
        return self.webhook_secret

    def set_allowed_ips(self, allowlist: Iterable[str] | None) -> list[str]:
        self.allowed_ips = self._normalize_allowed_ips(allowlist)
        self.save(update_fields=["allowed_ips", "updated_at"])
        return self.allowed_ips

    def set_settings(self, settings_dict: dict) -> dict:
        self.settings = settings_dict or {}
        self.save(update_fields=["settings", "updated_at"])
        return self.settings


class OrganizationMembership(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner", "Owner"
        ADMIN = "admin", "Admin"
        DEVELOPER = "developer", "Developer"
        BILLING_MANAGER = "billing_manager", "Billing Manager"
        VIEWER = "viewer", "Viewer"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE, related_name="memberships"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="organization_memberships",
    )
    role = models.CharField(max_length=32, choices=Role.choices, default=Role.VIEWER)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("organization", "user")]
        ordering = ["organization__name", "user__email"]
        indexes = [
            models.Index(fields=["organization", "user"]),
            models.Index(fields=["organization", "role"]),
        ]

    def __str__(self) -> str:
        return f"{self.user.email} @ {self.organization.name} ({self.role})"

    @classmethod
    def role_order(cls) -> list[str]:
        return [
            cls.Role.OWNER,
            cls.Role.ADMIN,
            cls.Role.BILLING_MANAGER,
            cls.Role.DEVELOPER,
            cls.Role.VIEWER,
        ]

    @classmethod
    def can_manage_members(cls, role: str) -> bool:
        return role in {cls.Role.OWNER, cls.Role.ADMIN}


class OrganizationAPIKey(models.Model):
    class Environment(models.TextChoices):
        LIVE = "live", "Live"
        SANDBOX = "sandbox", "Sandbox"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE, related_name="api_keys"
    )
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
        return f"{self.organization.name}:{self.environment}:{self.name}"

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


class OrganizationInvitation(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ACCEPTED = "accepted", "Accepted"
        REVOKED = "revoked", "Revoked"
        EXPIRED = "expired", "Expired"

    id = models.UUIDField(primary_key=True, default=uuid7, editable=False)
    organization = models.ForeignKey(
        Organization, on_delete=models.CASCADE, related_name="invitations"
    )
    invited_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="organization_invitations_sent",
    )
    accepted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="organization_invitations_accepted",
    )
    invitee_email = models.EmailField(db_index=True)
    role = models.CharField(
        max_length=32,
        choices=OrganizationMembership.Role.choices,
        default=OrganizationMembership.Role.VIEWER,
    )
    token_prefix = models.CharField(max_length=32, db_index=True)
    token_hash = models.CharField(max_length=255)
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.PENDING
    )
    expires_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "status"]),
            models.Index(fields=["organization", "invitee_email"]),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["organization", "invitee_email", "status"],
                name="uniq_org_invite_email_status",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.invitee_email} @ {self.organization.name} ({self.status})"

    def save(self, *args, **kwargs):
        if self.invitee_email:
            self.invitee_email = self.invitee_email.strip().lower()
        self.full_clean()
        return super().save(*args, **kwargs)

    @classmethod
    def generate_raw_token(cls) -> str:
        return f"org_inv_{secrets.token_urlsafe(32)}"

    @classmethod
    def create_invitation(
        cls,
        *,
        organization: Organization,
        invitee_email: str,
        role: str,
        invited_by=None,
        expires_in_days: int = 7,
    ) -> tuple["OrganizationInvitation", str]:
        raw_token = cls.generate_raw_token()
        invitation = cls.objects.create(
            organization=organization,
            invited_by=invited_by,
            invitee_email=invitee_email.strip().lower(),
            role=role,
            token_prefix=raw_token[:16],
            token_hash=make_password(raw_token),
            expires_at=timezone.now() + timedelta(days=expires_in_days),
        )
        return invitation, raw_token

    def clean(self):
        super().clean()
        if self.invitee_email:
            self.invitee_email = self.invitee_email.strip().lower()

    def verify_token(self, raw_token: str) -> bool:
        return check_password(raw_token, self.token_hash)

    def revoke(self) -> None:
        self.status = self.Status.REVOKED
        self.revoked_at = timezone.now()
        self.save(update_fields=["status", "revoked_at", "updated_at"])

    def mark_accepted(self, *, user) -> None:
        self.status = self.Status.ACCEPTED
        self.accepted_at = timezone.now()
        self.accepted_by = user
        self.save(update_fields=["status", "accepted_at", "accepted_by", "updated_at"])

    def mark_expired(self) -> None:
        self.status = self.Status.EXPIRED
        self.save(update_fields=["status", "updated_at"])


def resolve_invitation(raw_token: str) -> OrganizationInvitation | None:
    if not raw_token:
        return None
    prefix = raw_token[:16]
    candidates = OrganizationInvitation.objects.select_related(
        "organization", "invited_by", "accepted_by"
    ).filter(token_prefix=prefix)
    for candidate in candidates:
        if candidate.verify_token(raw_token):
            return candidate
    return None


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
