from __future__ import annotations

import re
import secrets
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone

from src.organizations.models import (
    Organization,
    OrganizationAPIKey,
    OrganizationInvitation,
    OrganizationMembership,
    resolve_invitation,
)
from src.payment_gateway.subscription_engine.models import AuditLog, SettlementBank

User = get_user_model()


def _role_rank(role: str) -> int:
    try:
        return OrganizationMembership.role_order().index(role)
    except ValueError:
        return len(OrganizationMembership.role_order())


def _highest_role(*roles: str | None) -> str | None:
    candidates = [role for role in roles if role]
    if not candidates:
        return None
    return sorted(candidates, key=_role_rank)[0]


def _audit(
    *,
    organization,
    actor,
    event_type: str,
    entity_type: str,
    entity_id,
    payload: dict | None = None,
):
    return AuditLog.objects.create(
        organization=organization,
        actor=actor,
        event_type=event_type,
        entity_type=entity_type,
        entity_id=entity_id,
        payload=payload or {},
    )


class OrganizationService:
    def __init__(
        self, *, organization: Organization | None = None, actor=None, user=None
    ):
        self.organization = organization
        self.actor = actor
        self.user = user

    def _actor_membership(
        self, organization: Organization
    ) -> OrganizationMembership | None:
        if not getattr(self.actor, "is_authenticated", False):
            return None
        return OrganizationMembership.objects.filter(
            organization=organization, user=self.actor
        ).first()

    def _require_manage_access(self, organization: Organization) -> None:
        if getattr(self.actor, "is_superuser", False):
            return
        membership = self._actor_membership(organization)
        if membership is None or membership.role not in {
            OrganizationMembership.Role.OWNER,
            OrganizationMembership.Role.ADMIN,
        }:
            raise ValidationError(
                {"detail": "You do not have permission to manage this organization."}
            )

    @staticmethod
    def _generate_slug(name: str) -> str:
        """Generate a URL-friendly slug from an organization name."""
        # Convert to lowercase and replace spaces with hyphens
        slug = re.sub(r"[^a-zA-Z0-9\s-]", "", name).strip().lower()
        slug = re.sub(r"[-\s]+", "-", slug)
        # Ensure it's not empty
        if not slug:
            slug = "org"
        return slug

    @transaction.atomic
    def create(
        self,
        *,
        name: str,
        slug: str,
        allowed_ips: list[str] | None = None,
        settings: dict | None = None,
        webhook_secret: str | None = None,
    ) -> Organization:
        # If the slug is already taken, append a short random suffix.
        # This mimics Vercel-style auto-disambiguation so users never have to
        # cycle through available names — they pick an org name and go.
        if Organization.objects.filter(slug=slug).exists():
            suffix = secrets.token_hex(4)  # 8 hex chars, e.g. "a1b2c3d4"
            slug = f"{slug}_{suffix}"
        organization = Organization(
            name=name,
            slug=slug,
            allowed_ips=allowed_ips or [],
            settings=settings or {},
            webhook_secret=webhook_secret or "",
        )
        organization.save()
        if getattr(self.actor, "is_authenticated", False):
            OrganizationMembership.objects.get_or_create(
                organization=organization,
                user=self.actor,
                defaults={"role": OrganizationMembership.Role.OWNER},
            )
        return organization

    @transaction.atomic
    def create_organization(self, *, name: str) -> Organization:
        """
        Create an organization during onboarding with auto-generated slug.
        Used for onboarding flow where user is provided via self.user instead of self.actor.
        """
        slug = self._generate_slug(name)
        # Ensure slug is unique
        base_slug = slug
        counter = 1
        while Organization.objects.filter(slug=slug).exists():
            slug = f"{base_slug}-{counter}"
            counter += 1

        organization = Organization(
            name=name,
            slug=slug,
            allowed_ips=[],
            settings={},
        )
        organization.save()

        if self.user:
            OrganizationMembership.objects.get_or_create(
                organization=organization,
                user=self.user,
                defaults={"role": OrganizationMembership.Role.OWNER},
            )
        return organization

    def get_invites_for_user(self):
        """Get pending organization invitations for the user."""
        if not self.user:
            return OrganizationInvitation.objects.none()
        return OrganizationInvitation.objects.filter(
            invitee_email__iexact=self.user.email,
            status=OrganizationInvitation.Status.PENDING,
            expires_at__gt=timezone.now(),
        ).select_related("organization", "invited_by")

    def get_organization_invite(self, *, invite_id):
        """Get a specific organization invitation by ID for the user."""
        if not self.user:
            return None
        return (
            OrganizationInvitation.objects.filter(
                id=invite_id,
                invitee_email__iexact=self.user.email,
                status=OrganizationInvitation.Status.PENDING,
                expires_at__gt=timezone.now(),
            )
            .select_related("organization", "invited_by")
            .first()
        )

    @transaction.atomic
    def accept_invitation(self, invitation: OrganizationInvitation) -> None:
        """Accept an organization invitation during onboarding."""
        if invitation.status != OrganizationInvitation.Status.PENDING:
            raise ValidationError({"detail": "Invitation is not pending."})
        if invitation.expires_at <= timezone.now():
            invitation.mark_expired()
            raise ValidationError({"detail": "Invitation has expired."})

        membership, _created = OrganizationMembership.objects.get_or_create(
            organization=invitation.organization,
            user=self.user,
            defaults={"role": invitation.role},
        )
        invitation.mark_accepted(user=self.user)

    @transaction.atomic
    def decline_invitation(self, invitation: OrganizationInvitation) -> None:
        """Decline an organization invitation during onboarding."""
        if invitation.status != OrganizationInvitation.Status.PENDING:
            raise ValidationError({"detail": "Invitation is not pending."})
        invitation.revoke()

    @transaction.atomic
    def update(self, organization: Organization, **fields) -> Organization:
        self._require_manage_access(organization)
        if "settlement_settings" in fields:
            self._validate_settlement_settings(fields["settlement_settings"])
        for key, value in fields.items():
            if value is not None:
                setattr(organization, key, value)
        organization.save()
        return organization

    @staticmethod
    def _validate_settlement_settings(settings: dict | None) -> None:
        if settings is None:
            return
        if not isinstance(settings, dict):
            raise ValidationError(
                {"settlement_settings": "Settlement settings must be a JSON object."}
            )
        allowed_keys = {
            "allow_settlement_bank_api_creation",
            "allow_non_admin_settlement_bank_creation",
        }
        for key in settings:
            if key not in allowed_keys:
                raise ValidationError(
                    {"settlement_settings": f"Unknown settlement setting: {key}"}
                )
            if not isinstance(settings[key], bool):
                raise ValidationError(
                    {"settlement_settings": f"{key} must be a boolean."}
                )

    @transaction.atomic
    def deactivate(self, organization: Organization) -> Organization:
        self._require_manage_access(organization)
        organization.is_active = False
        organization.save(update_fields=["is_active", "updated_at"])
        return organization

    @transaction.atomic
    def rotate_webhook_secret(self, organization: Organization) -> str:
        self._require_manage_access(organization)
        secret = organization.rotate_webhook_secret()
        _audit(
            organization=organization,
            actor=self.actor,
            event_type="webhook_secret.rotated",
            entity_type="Organization",
            entity_id=organization.pk,
            payload={"actor_id": str(self.actor.pk) if self.actor else None},
        )
        return secret

    @transaction.atomic
    def update_settings(
        self, organization: Organization, settings: dict
    ) -> Organization:
        self._require_manage_access(organization)
        organization.set_settings(settings)
        return organization

    @transaction.atomic
    def set_allowed_ips(
        self, organization: Organization, allowlist: list[str] | None
    ) -> Organization:
        self._require_manage_access(organization)
        organization.set_allowed_ips(allowlist)
        _audit(
            organization=organization,
            actor=self.actor,
            event_type="organization.allowed_ips_updated",
            entity_type="Organization",
            entity_id=organization.pk,
            payload={"allowed_ips": organization.allowed_ips},
        )
        return organization


class OrganizationMembershipService:
    def __init__(self, *, organization: Organization | None = None, actor=None):
        self.organization = organization
        self.actor = actor

    def _require_manage_access(self, organization: Organization) -> None:
        if getattr(self.actor, "is_superuser", False):
            return
        membership = OrganizationMembership.objects.filter(
            organization=organization, user=self.actor
        ).first()
        if membership is None or membership.role not in {
            OrganizationMembership.Role.OWNER,
            OrganizationMembership.Role.ADMIN,
        }:
            raise ValidationError(
                {"detail": "You do not have permission to manage memberships."}
            )

    @transaction.atomic
    def add_member(
        self, *, organization: Organization, user, role: str
    ) -> OrganizationMembership:
        self._require_manage_access(organization)
        if role not in OrganizationMembership.Role.values:
            raise ValidationError({"role": "Invalid organization role."})
        membership, created = OrganizationMembership.objects.get_or_create(
            organization=organization,
            user=user,
            defaults={"role": role},
        )
        if not created and _role_rank(role) < _role_rank(membership.role):
            membership.role = role
            membership.save(update_fields=["role"])
        return membership

    @transaction.atomic
    def update_member(
        self, membership: OrganizationMembership, *, role: str
    ) -> OrganizationMembership:
        self._require_manage_access(membership.organization)
        if role not in OrganizationMembership.Role.values:
            raise ValidationError({"role": "Invalid organization role."})
        membership.role = role
        membership.save(update_fields=["role"])
        return membership

    @transaction.atomic
    def remove_member(self, membership: OrganizationMembership) -> None:
        self._require_manage_access(membership.organization)
        membership.delete()


class OrganizationInvitationService:
    def __init__(self, *, organization: Organization | None = None, actor=None):
        self.organization = organization
        self.actor = actor

    def _require_manage_access(self, organization: Organization) -> None:
        if getattr(self.actor, "is_superuser", False):
            return
        membership = OrganizationMembership.objects.filter(
            organization=organization, user=self.actor
        ).first()
        if membership is None or membership.role not in {
            OrganizationMembership.Role.OWNER,
            OrganizationMembership.Role.ADMIN,
            OrganizationMembership.Role.BILLING_MANAGER,
        }:
            raise ValidationError(
                {"detail": "You do not have permission to manage invitations."}
            )

    @transaction.atomic
    def create_invitation(
        self,
        *,
        organization: Organization,
        invitee_email: str,
        role: str,
        expires_in_days: int = 7,
    ) -> tuple[OrganizationInvitation, str]:
        self._require_manage_access(organization)
        invitee_email = invitee_email.strip().lower()
        if role not in OrganizationMembership.Role.values:
            raise ValidationError({"role": "Invalid organization role."})
        if OrganizationMembership.objects.filter(
            organization=organization, user__email__iexact=invitee_email
        ).exists():
            raise ValidationError(
                {"invitee_email": "This user is already a member of the organization."}
            )
        pending = OrganizationInvitation.objects.filter(
            organization=organization,
            invitee_email=invitee_email,
            status=OrganizationInvitation.Status.PENDING,
        ).first()
        if pending:
            raise ValidationError(
                {"invitee_email": "A pending invitation already exists for this email."}
            )
        invitation, raw_token = OrganizationInvitation.create_invitation(
            organization=organization,
            invitee_email=invitee_email,
            role=role,
            invited_by=self.actor
            if getattr(self.actor, "is_authenticated", False)
            else None,
            expires_in_days=expires_in_days,
        )
        return invitation, raw_token

    @transaction.atomic
    def resend_invitation(
        self, invitation: OrganizationInvitation, *, expires_in_days: int = 7
    ) -> tuple[OrganizationInvitation, str]:
        self._require_manage_access(invitation.organization)
        if invitation.status != OrganizationInvitation.Status.PENDING:
            raise ValidationError({"detail": "Only pending invitations can be resent."})
        raw_token = OrganizationInvitation.generate_raw_token()
        invitation.token_prefix = raw_token[:16]
        invitation.token_hash = make_password(raw_token)
        invitation.expires_at = timezone.now() + timedelta(days=expires_in_days)
        invitation.save(
            update_fields=["token_prefix", "token_hash", "expires_at", "updated_at"]
        )
        return invitation, raw_token

    @transaction.atomic
    def revoke_invitation(
        self, invitation: OrganizationInvitation
    ) -> OrganizationInvitation:
        self._require_manage_access(invitation.organization)
        invitation.revoke()
        return invitation

    @transaction.atomic
    def accept_invitation(self, *, raw_token: str, user) -> OrganizationInvitation:
        invitation = resolve_invitation(raw_token)
        if invitation is None:
            raise ValidationError({"token": "Invalid invitation token."})
        return self._finalize_accept(invitation, user)

    @transaction.atomic
    def accept_my_invitation(self, *, invitation_id, user) -> OrganizationInvitation:
        invitation = OrganizationInvitation.objects.filter(
            pk=invitation_id, invitee_email=user.email.strip().lower()
        ).first()
        if invitation is None:
            raise ValidationError({"detail": "Invitation not found."})
        return self._finalize_accept(invitation, user)

    def _finalize_accept(
        self, invitation: OrganizationInvitation, user
    ) -> OrganizationInvitation:
        if invitation.status == OrganizationInvitation.Status.REVOKED:
            raise ValidationError({"detail": "This invitation has been revoked."})
        if invitation.status == OrganizationInvitation.Status.ACCEPTED:
            raise ValidationError(
                {"detail": "This invitation has already been accepted."}
            )
        if invitation.expires_at <= timezone.now():
            invitation.mark_expired()
            raise ValidationError({"detail": "This invitation has expired."})
        if user.email.strip().lower() != invitation.invitee_email:
            raise ValidationError(
                {"detail": "This invitation was issued to a different email address."}
            )

        membership, _created = OrganizationMembership.objects.get_or_create(
            organization=invitation.organization,
            user=user,
            defaults={"role": invitation.role},
        )
        best_role = _highest_role(membership.role, invitation.role)
        if best_role and best_role != membership.role:
            membership.role = best_role
            membership.save(update_fields=["role"])
        invitation.mark_accepted(user=user)
        return invitation


class OrganizationAPIKeyService:
    def __init__(self, *, organization: Organization | None = None, actor=None):
        self.organization = organization
        self.actor = actor

    def _require_manage_access(self, organization: Organization) -> None:
        if getattr(self.actor, "is_superuser", False):
            return
        membership = OrganizationMembership.objects.filter(
            organization=organization, user=self.actor
        ).first()
        if membership is None or membership.role not in {
            OrganizationMembership.Role.OWNER,
            OrganizationMembership.Role.ADMIN,
        }:
            raise ValidationError(
                {"detail": "You do not have permission to manage API keys."}
            )

    @transaction.atomic
    def create_key(
        self, *, organization: Organization, name: str, environment: str
    ) -> tuple[OrganizationAPIKey, str]:
        self._require_manage_access(organization)
        if environment not in OrganizationAPIKey.Environment.values:
            raise ValidationError({"environment": "Invalid API key environment."})
        if environment == OrganizationAPIKey.Environment.LIVE:
            has_settlement_bank = SettlementBank.objects.filter(
                organization=organization, deleted_at__isnull=True
            ).exists()
            if not has_settlement_bank:
                raise ValidationError(
                    {
                        "environment": (
                            "At least one settlement bank is required before creating a live API key."
                        )
                    }
                )
        api_key, raw_key = OrganizationAPIKey.create_key(
            organization=organization,
            name=name,
            environment=environment,
        )
        _audit(
            organization=organization,
            actor=self.actor,
            event_type="api_key.created",
            entity_type="OrganizationAPIKey",
            entity_id=api_key.pk,
            payload={"name": name, "environment": environment},
        )
        return api_key, raw_key

    @transaction.atomic
    def revoke_key(self, api_key: OrganizationAPIKey) -> OrganizationAPIKey:
        self._require_manage_access(api_key.organization)
        api_key.revoke()
        _audit(
            organization=api_key.organization,
            actor=self.actor,
            event_type="api_key.revoked",
            entity_type="OrganizationAPIKey",
            entity_id=api_key.pk,
            payload={"name": api_key.name, "environment": api_key.environment},
        )
        return api_key

    @transaction.atomic
    def update_key(
        self, api_key: OrganizationAPIKey, *, name: str
    ) -> OrganizationAPIKey:
        self._require_manage_access(api_key.organization)
        old_name = api_key.name
        api_key.name = name
        api_key.save(update_fields=["name"])
        _audit(
            organization=api_key.organization,
            actor=self.actor,
            event_type="api_key.updated",
            entity_type="OrganizationAPIKey",
            entity_id=api_key.pk,
            payload={"old_name": old_name, "new_name": name},
        )
        return api_key

    @transaction.atomic
    def rotate_key(self, api_key: OrganizationAPIKey) -> tuple[OrganizationAPIKey, str]:
        self._require_manage_access(api_key.organization)
        new_key, raw_key = OrganizationAPIKey.create_key(
            organization=api_key.organization,
            name=api_key.name,
            environment=api_key.environment,
        )
        api_key.revoke()
        _audit(
            organization=api_key.organization,
            actor=self.actor,
            event_type="api_key.rotated",
            entity_type="OrganizationAPIKey",
            entity_id=new_key.pk,
            payload={
                "name": api_key.name,
                "environment": api_key.environment,
                "revoked_key_id": str(api_key.pk),
            },
        )
        return new_key, raw_key
