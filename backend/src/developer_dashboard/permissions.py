from rest_framework.permissions import BasePermission


class IsOrganizationMember(BasePermission):
    """
    Permission for the internal dashboard surface.

    Requires:
      - authenticated user (session/JWT)
      - active organization stored on the request
      - user is an active member of that organization
    """

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        organization = getattr(request, "organization", None)
        if not organization:
            return False

        membership = organization.memberships.filter(user=user, status="active").first()
        return membership is not None
