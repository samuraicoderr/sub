from __future__ import annotations

from django.contrib.auth import get_user_model
from rest_framework import serializers

from src.organizations.models import (
    Organization,
    OrganizationAPIKey,
    OrganizationInvitation,
    OrganizationMembership,
)

User = get_user_model()


class OrganizationSerializer(serializers.ModelSerializer):
    retry_settings = serializers.SerializerMethodField()
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = (
            "id",
            "name",
            "slug",
            "is_active",
            "allowed_ips",
            "webhook_secret",
            "settings",
            "retry_settings",
            "member_count",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "webhook_secret",
            "retry_settings",
            "member_count",
            "created_at",
            "updated_at",
        )

    def get_retry_settings(self, obj):
        return obj.retry_settings

    def get_member_count(self, obj):
        return obj.memberships.count()


class OrganizationCreateSerializer(serializers.ModelSerializer):
    slug = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = Organization
        fields = (
            "name",
            "slug",
            "allowed_ips",
            "settings",
            "nomba_account_id",
            "nomba_client_id",
            "nomba_client_secret",
        )
        validators = []  # Remove model-level unique-together validation

    def validate_allowed_ips(self, value):
        return Organization._normalize_allowed_ips(value)


class OrganizationUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = (
            "name",
            "slug",
            "is_active",
            "allowed_ips",
            "settings",
            "nomba_account_id",
            "nomba_client_id",
            "nomba_client_secret",
        )

    def validate_allowed_ips(self, value):
        return Organization._normalize_allowed_ips(value)


class OrganizationMembershipSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = OrganizationMembership
        fields = (
            "id",
            "organization",
            "user",
            "user_email",
            "user_name",
            "role",
            "created_at",
        )
        read_only_fields = ("id", "created_at", "user_email", "user_name")

    def get_user_name(self, obj):
        return obj.user.get_full_name() or obj.user.get_username()


class OrganizationMembershipCreateSerializer(serializers.Serializer):
    organization = serializers.PrimaryKeyRelatedField(
        queryset=Organization.objects.all()
    )
    user = serializers.PrimaryKeyRelatedField(queryset=User.objects.all())
    role = serializers.ChoiceField(choices=OrganizationMembership.Role.choices)


class OrganizationMembershipUpdateSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=OrganizationMembership.Role.choices)


class OrganizationInvitationSerializer(serializers.ModelSerializer):
    invited_by_email = serializers.EmailField(source="invited_by.email", read_only=True)
    accepted_by_email = serializers.EmailField(
        source="accepted_by.email", read_only=True
    )

    class Meta:
        model = OrganizationInvitation
        fields = (
            "id",
            "organization",
            "invitee_email",
            "role",
            "status",
            "expires_at",
            "accepted_at",
            "revoked_at",
            "invited_by",
            "invited_by_email",
            "accepted_by",
            "accepted_by_email",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "status",
            "accepted_at",
            "revoked_at",
            "invited_by",
            "invited_by_email",
            "accepted_by",
            "accepted_by_email",
            "created_at",
            "updated_at",
        )


class OrganizationInvitationCreateSerializer(serializers.Serializer):
    organization = serializers.PrimaryKeyRelatedField(
        queryset=Organization.objects.all()
    )
    invitee_email = serializers.EmailField()
    role = serializers.ChoiceField(choices=OrganizationMembership.Role.choices)
    expires_in_days = serializers.IntegerField(
        required=False, min_value=1, max_value=90, default=7
    )


class OrganizationInvitationAcceptSerializer(serializers.Serializer):
    token = serializers.CharField(max_length=255)


class OrganizationAPIKeySerializer(serializers.ModelSerializer):
    raw_key = serializers.CharField(read_only=True)

    class Meta:
        model = OrganizationAPIKey
        fields = (
            "id",
            "organization",
            "name",
            "environment",
            "key_prefix",
            "last4",
            "is_active",
            "revoked_at",
            "raw_key",
            "created_at",
        )
        read_only_fields = (
            "id",
            "key_prefix",
            "last4",
            "is_active",
            "revoked_at",
            "raw_key",
            "created_at",
        )


class OrganizationAPIKeyCreateSerializer(serializers.Serializer):
    organization = serializers.PrimaryKeyRelatedField(
        queryset=Organization.objects.all()
    )
    name = serializers.CharField(max_length=255)
    environment = serializers.ChoiceField(
        choices=OrganizationAPIKey.Environment.choices
    )


class OrganizationAPIKeyUpdateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=255)


class MinOrganizationSerializer(serializers.ModelSerializer):
    """Minimal organization serializer for onboarding responses."""

    class Meta:
        model = Organization
        fields = ("id", "name", "slug", "is_active")
        read_only_fields = ("id", "name", "slug", "is_active")


class MinOrganizationInvitationSerializer(serializers.ModelSerializer):
    """Minimal invitation serializer for onboarding responses."""

    organization = MinOrganizationSerializer(read_only=True)

    class Meta:
        model = OrganizationInvitation
        fields = (
            "id",
            "organization",
            "invitee_email",
            "role",
            "status",
            "expires_at",
            "created_at",
        )
        read_only_fields = (
            "id",
            "organization",
            "invitee_email",
            "role",
            "status",
            "expires_at",
            "created_at",
        )
