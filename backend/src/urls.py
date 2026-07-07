from django.conf import settings
from django.conf.urls.static import static
from django.http import JsonResponse
from django.urls import include, path, re_path, reverse_lazy
from django.views.generic.base import RedirectView
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

from .lib.django.superlazyroutertools import super_lazy_path

# ==================================================================================================
# Surface selection
# ==================================================================================================
# PLATFORM_SURFACE controls which public-facing endpoint groups are mounted:
#   DEVELOPER_API       — only the developer_api surface (API-key auth)
#   DEVELOPER_DASHBOARD — only the developer_dashboard surface (session auth)
#   ALL                 — both surfaces (default for local dev)
# Health and schema endpoints are always mounted regardless of surface.

urlpatterns = []
SURFACE = getattr(settings, "PLATFORM_SURFACE", "ALL")
_surface_choices = {"DEVELOPER_API", "DEVELOPER_DASHBOARD", "ALL"}
if SURFACE not in _surface_choices:
    raise ValueError(
        f"PLATFORM_SURFACE must be one of {sorted(_surface_choices)}, got {SURFACE!r}."
    )


# ==================================================================================================
# Shared routers — always mounted regardless of surface.
# These carry auth, users, organizations, notifications, and password reset
# flows that both the developer_api and developer_dashboard deployments need.
# ==================================================================================================


shared_routers = []

if SURFACE in ("DEVELOPER_DASHBOARD", "ALL"):
    from src.common.urls import common_router
    from src.developer_dashboard.urls import developer_dashboard_router
    from src.files.urls import files_router
    from src.notifications.urls import notification_router
    from src.organizations.urls import organizations_router
    from src.reset_password.routes import password_reset_router
    from src.users.auth import RefreshTokenView
    from src.users.urls import (
        auth_router,
        oauth_router,
        users_router,
    )

    shared_routers.extend(
        [
            [users_router, "user"],
            [auth_router, "auth"],
            [oauth_router, "oauth"],
            # [files_router, "files"],
            [notification_router, "notifications"],
            [organizations_router, "organizations"],
            # [common_router, "common"],
            [password_reset_router, "password_reset", "password_reset"],
            [developer_dashboard_router, "developer_dashboard"],
        ]
    )

    django_urls = [
        path("api-auth/", include("rest_framework.urls", namespace="rest_framework")),
        path(
            "api/v1/auth/login/refresh_token/",
            RefreshTokenView.as_view(),
            name="token_refresh",
        ),
        path(
            "api/nomba/",
            include("src.payment_gateway.nomba_webhooks.urls", namespace="nomba_webhooks"),
        ),
    ]
    urlpatterns += django_urls
    


if SURFACE in ("DEVELOPER_API", "ALL"):
    from src.developer_api.urls import (
        developer_api_router,
    )
    from src.developer_api.urls import (
        urlpatterns as developer_api_urlpatterns,
    )

    shared_routers.extend(
        [
            [developer_api_router, "developer_api"],
        ]
    )
    urlpatterns += [
        path("api/v1/", include((developer_api_urlpatterns, "developer_api"))),
    ]


def health(request):
    return JsonResponse({"status": "ok", "message": "We cool homie"})


swagger_urls = [
    # OpenAPI schema endpoint
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    # Swagger UI
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    # Redoc UI (optional)
    path("api/redocs/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
    path("health/", health, name="health"),
    # the 'api-root' from django rest-frameworks default router
    re_path(r"^$", RedirectView.as_view(url=reverse_lazy("api-root"), permanent=False)),
]


urlpatterns += [
    *super_lazy_path("api/v1/", shared_routers, use_tag_as_default_namespace=False),
]
urlpatterns += swagger_urls
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
