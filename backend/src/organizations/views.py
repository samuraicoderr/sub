from __future__ import annotations

from django.shortcuts import get_object_or_404
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import MethodNotAllowed, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from src.lib.django.views_mixin import ViewSetHelperMixin
from src.organizations.models import (
    Organization,
    OrganizationAPIKey,
    OrganizationInvitation,
    OrganizationMembership,
)
from src.organizations.permissions import (
    IsOrganizationAdmin,
    IsOrganizationMember,
    IsOrganizationOwner,
)
from src.organizations.selectors import (
    api_keys_for_organization,
    invitations_for_organization,
    memberships_for_organization,
    memberships_for_user,
    organizations_for_user,
    pending_invitations_for_user,
)
from src.organizations.serializers import (
    OrganizationAPIKeyCreateSerializer,
    OrganizationAPIKeySerializer,
    OrganizationAPIKeyUpdateSerializer,
    OrganizationCreateSerializer,
    OrganizationInvitationAcceptSerializer,
    OrganizationInvitationCreateSerializer,
    OrganizationInvitationSerializer,
    OrganizationMembershipCreateSerializer,
    OrganizationMembershipSerializer,
    OrganizationMembershipUpdateSerializer,
    OrganizationSerializer,
    OrganizationUpdateSerializer,
)
from src.organizations.services import (
    OrganizationAPIKeyService,
    OrganizationInvitationService,
    OrganizationMembershipService,
    OrganizationService,
)
from src.users.permissions import IsVerifiedUser


class OrganizationViewSet(ViewSetHelperMixin, viewsets.ModelViewSet):
    queryset = Organization.objects.all()
    serializers = {
        "default": OrganizationSerializer,
        "create": OrganizationCreateSerializer,
        "update": OrganizationUpdateSerializer,
        "partial_update": OrganizationUpdateSerializer,
    }
    permissions = {
        "default": [IsVerifiedUser, IsOrganizationMember],
        "create": [IsVerifiedUser],
        "update": [IsVerifiedUser, IsOrganizationAdmin],
        "partial_update": [IsVerifiedUser, IsOrganizationAdmin],
        "destroy": [IsVerifiedUser, IsOrganizationOwner],
        "rotate_webhook_secret": [IsVerifiedUser, IsOrganizationAdmin],
    }

    def get_queryset(self):
        return organizations_for_user(self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service = OrganizationService(actor=request.user)
        organization = service.create(**serializer.validated_data)
        output = OrganizationSerializer(
            organization, context=self.get_serializer_context()
        ).data
        output["webhook_secret"] = organization.webhook_secret
        return Response(output, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        organization = self.get_object()
        serializer = self.get_serializer(
            organization, data=request.data, partial=kwargs.pop("partial", False)
        )
        serializer.is_valid(raise_exception=True)
        service = OrganizationService(actor=request.user)
        organization = service.update(organization, **serializer.validated_data)
        return Response(
            OrganizationSerializer(
                organization, context=self.get_serializer_context()
            ).data
        )

    def destroy(self, request, *args, **kwargs):
        organization = self.get_object()
        OrganizationService(actor=request.user).deactivate(organization)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def rotate_webhook_secret(self, request, *args, **kwargs):
        organization = self.get_object()
        secret = OrganizationService(actor=request.user).rotate_webhook_secret(
            organization
        )
        return Response(
            {"organization": str(organization.pk), "webhook_secret": secret}
        )

    @action(detail=False, methods=["get"])
    def mine(self, request, *args, **kwargs):
        serializer = OrganizationSerializer(
            self.get_queryset(), many=True, context=self.get_serializer_context()
        )
        return Response(serializer.data)


class OrganizationMembershipViewSet(ViewSetHelperMixin, viewsets.ModelViewSet):
    queryset = OrganizationMembership.objects.select_related("organization", "user")
    serializers = {
        "default": OrganizationMembershipSerializer,
        "create": OrganizationMembershipCreateSerializer,
        "update": OrganizationMembershipUpdateSerializer,
        "partial_update": OrganizationMembershipUpdateSerializer,
    }
    permissions = {
        "default": [IsVerifiedUser, IsOrganizationMember],
        "create": [IsVerifiedUser, IsOrganizationAdmin],
        "update": [IsVerifiedUser, IsOrganizationAdmin],
        "partial_update": [IsVerifiedUser, IsOrganizationAdmin],
        "destroy": [IsVerifiedUser, IsOrganizationAdmin],
    }

    def get_queryset(self):
        organization_id = self.request.query_params.get("organization")
        if organization_id:
            organization = get_object_or_404(Organization, pk=organization_id)
            return memberships_for_organization(organization)
        return memberships_for_user(self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service = OrganizationMembershipService(actor=request.user)
        membership = service.add_member(**serializer.validated_data)
        return Response(
            OrganizationMembershipSerializer(
                membership, context=self.get_serializer_context()
            ).data,
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        membership = self.get_object()
        serializer = self.get_serializer(
            membership, data=request.data, partial=kwargs.pop("partial", False)
        )
        serializer.is_valid(raise_exception=True)
        service = OrganizationMembershipService(actor=request.user)
        membership = service.update_member(
            membership, role=serializer.validated_data["role"]
        )
        return Response(
            OrganizationMembershipSerializer(
                membership, context=self.get_serializer_context()
            ).data
        )

    def destroy(self, request, *args, **kwargs):
        membership = self.get_object()
        OrganizationMembershipService(actor=request.user).remove_member(membership)
        return Response(status=status.HTTP_204_NO_CONTENT)


class OrganizationInvitationViewSet(ViewSetHelperMixin, viewsets.ModelViewSet):
    queryset = OrganizationInvitation.objects.select_related(
        "organization", "invited_by", "accepted_by"
    )
    serializers = {
        "default": OrganizationInvitationSerializer,
        "create": OrganizationInvitationCreateSerializer,
        "accept": OrganizationInvitationAcceptSerializer,
    }
    permissions = {
        "default": [IsVerifiedUser, IsOrganizationMember],
        "create": [IsVerifiedUser, IsOrganizationAdmin],
        "update": [IsVerifiedUser, IsOrganizationAdmin],
        "partial_update": [IsVerifiedUser, IsOrganizationAdmin],
        "destroy": [IsVerifiedUser, IsOrganizationAdmin],
        "resend": [IsVerifiedUser, IsOrganizationAdmin],
        "accept": [IsAuthenticated],
    }

    def get_queryset(self):
        organization_id = self.request.query_params.get("organization")
        if organization_id:
            organization = get_object_or_404(Organization, pk=organization_id)
            return invitations_for_organization(organization)
        return OrganizationInvitation.objects.filter(
            organization__memberships__user=self.request.user
        ).distinct()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service = OrganizationInvitationService(actor=request.user)
        invitation, raw_token = service.create_invitation(**serializer.validated_data)
        data = OrganizationInvitationSerializer(
            invitation, context=self.get_serializer_context()
        ).data
        data["token"] = raw_token
        return Response(data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        invitation = self.get_object()
        OrganizationInvitationService(actor=request.user).revoke_invitation(invitation)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PUT")

    def partial_update(self, request, *args, **kwargs):
        raise MethodNotAllowed("PATCH")

    @action(detail=True, methods=["post"])
    def resend(self, request, *args, **kwargs):
        invitation = self.get_object()
        _, raw_token = OrganizationInvitationService(
            actor=request.user
        ).resend_invitation(invitation)
        return Response({"id": str(invitation.pk), "token": raw_token})

    @action(detail=False, methods=["post"])
    def accept(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        invitation = OrganizationInvitationService(
            actor=request.user
        ).accept_invitation(
            raw_token=serializer.validated_data["token"],
            user=request.user,
        )
        data = OrganizationInvitationSerializer(
            invitation, context=self.get_serializer_context()
        ).data
        return Response(data)

    @action(detail=False, methods=["get"], permission_classes=[IsAuthenticated])
    def my_invitations(self, request, *args, **kwargs):
        queryset = pending_invitations_for_user(request.user)
        serializer = OrganizationInvitationSerializer(
            queryset, many=True, context=self.get_serializer_context()
        )
        return Response(serializer.data)

    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated])
    def accept_my_invitation(self, request, *args, **kwargs):
        invitation_id = request.data.get("invitation_id")
        if not invitation_id:
            raise ValidationError({"invitation_id": "This field is required."})
        invitation = OrganizationInvitationService(
            actor=request.user
        ).accept_my_invitation(invitation_id=invitation_id, user=request.user)
        data = OrganizationInvitationSerializer(
            invitation, context=self.get_serializer_context()
        ).data
        return Response(data)


class OrganizationAPIKeyViewSet(ViewSetHelperMixin, viewsets.ModelViewSet):
    queryset = OrganizationAPIKey.objects.select_related("organization")
    serializers = {
        "default": OrganizationAPIKeySerializer,
        "create": OrganizationAPIKeyCreateSerializer,
        "update": OrganizationAPIKeyUpdateSerializer,
        "partial_update": OrganizationAPIKeyUpdateSerializer,
    }
    permissions = {
        "default": [IsVerifiedUser, IsOrganizationMember],
        "create": [IsVerifiedUser, IsOrganizationAdmin],
        "update": [IsVerifiedUser, IsOrganizationAdmin],
        "partial_update": [IsVerifiedUser, IsOrganizationAdmin],
        "destroy": [IsVerifiedUser, IsOrganizationAdmin],
        "rotate": [IsVerifiedUser, IsOrganizationAdmin],
    }

    def get_queryset(self):
        organization_id = self.request.query_params.get("organization")
        if organization_id:
            organization = get_object_or_404(Organization, pk=organization_id)
            return api_keys_for_organization(organization)
        return OrganizationAPIKey.objects.filter(
            organization__memberships__user=self.request.user
        ).distinct()

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        service = OrganizationAPIKeyService(actor=request.user)
        api_key, raw_key = service.create_key(**serializer.validated_data)
        data = OrganizationAPIKeySerializer(
            api_key, context=self.get_serializer_context()
        ).data
        data["raw_key"] = raw_key
        return Response(data, status=status.HTTP_201_CREATED)

    def destroy(self, request, *args, **kwargs):
        api_key = self.get_object()
        OrganizationAPIKeyService(actor=request.user).revoke_key(api_key)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def update(self, request, *args, **kwargs):
        api_key = self.get_object()
        serializer = self.get_serializer(
            api_key, data=request.data, partial=kwargs.pop("partial", False)
        )
        serializer.is_valid(raise_exception=True)
        updated = OrganizationAPIKeyService(actor=request.user).update_key(
            api_key, name=serializer.validated_data["name"]
        )
        data = OrganizationAPIKeySerializer(
            updated, context=self.get_serializer_context()
        ).data
        return Response(data)

    @action(detail=True, methods=["post"])
    def rotate(self, request, *args, **kwargs):
        api_key = self.get_object()
        new_key, raw_key = OrganizationAPIKeyService(actor=request.user).rotate_key(
            api_key
        )
        data = OrganizationAPIKeySerializer(
            new_key, context=self.get_serializer_context()
        ).data
        data["raw_key"] = raw_key
        return Response(data)
