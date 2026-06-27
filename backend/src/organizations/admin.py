from django.contrib import admin

from .models import Organization, OrganizationAPIKey, OrganizationInvitation, OrganizationMembership


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "is_active", "created_at")
    search_fields = ("name", "slug")
    list_filter = ("is_active",)


@admin.register(OrganizationMembership)
class OrganizationMembershipAdmin(admin.ModelAdmin):
    list_display = ("organization", "user", "role", "created_at")
    list_filter = ("role",)
    search_fields = ("organization__name", "user__email")


@admin.register(OrganizationAPIKey)
class OrganizationAPIKeyAdmin(admin.ModelAdmin):
    list_display = ("name", "organization", "environment", "is_active", "created_at")
    list_filter = ("environment", "is_active")
    search_fields = ("name", "organization__name", "key_prefix")


@admin.register(OrganizationInvitation)
class OrganizationInvitationAdmin(admin.ModelAdmin):
    list_display = ("invitee_email", "organization", "role", "status", "expires_at", "created_at")
    list_filter = ("role", "status")
    search_fields = ("invitee_email", "organization__name")
