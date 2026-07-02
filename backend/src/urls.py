from django.conf import settings
from django.urls import path, re_path, include, reverse_lazy
from django.conf.urls.static import static
from django.views.generic.base import RedirectView
from django.urls import reverse_lazy
from django.conf import settings

from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.routers import DefaultRouter
from django.http import JsonResponse

from src.users.auth import (
    TokenPairView__FirstFactor,
    TokenPairView__SecondFactor,
    RefreshTokenView,
)
from src.files.urls import files_router
from src.organizations.urls import organizations_router
from src.users.urls import (
    users_router,
    auth_router,
    oauth_router,
)
from src.developer_api.urls import developer_api_router
from src.developer_dashboard.urls import developer_dashboard_router
from src.common.urls import common_router
from src.notifications.urls import notification_router
from src.reset_password.routes import password_reset_router

# app's management routers

from .lib.django.superlazyroutertools import super_lazy_path


# ==================================================================================================

sub_routers = [
    [users_router, "user"],
    [auth_router, "auth"],
    [oauth_router, "oauth"],
    # [files_router, "files"],
    [notification_router, "notifications"],
    [organizations_router, "organizations"],
    [developer_api_router, "developer_api"],
    [developer_dashboard_router, "developer_dashboard"],
    # [common_router, "common"],
    [password_reset_router, "password_reset", "password_reset"],
    # App's Studio routes
    # ... other routers
]


urlpatterns = [
    # api
    *super_lazy_path("api/v1/", sub_routers, use_tag_as_default_namespace=False),
]


django_urls = [
    # auth
    path("api-auth/", include("rest_framework.urls", namespace="rest_framework")),
    # Legacy login endpoints
    # path(
    #     "api/v1/login/token/1stfactor/",
    #     TokenPairView__FirstFactor.as_view(),
    #     name="token_obtain_pair",
    # ),
    # path(
    #     "api/v1/login/token/2stfactor/",
    #     TokenPairView__SecondFactor.as_view(),
    #     name="token_obtain_pair2",
    # ),
    path(
        "api/v1/auth/login/refresh_token/", RefreshTokenView.as_view(), name="token_refresh"
    ),
    # admin panel
    # path('admin/', admin.site.urls),    # disable the django admin site
    # path('jet/', include('jet.urls')),  # Updated from url() to path()
    # summernote editor
    # path("summernote/", include("django_summernote.urls")),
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
    # path("health/", include("health_check.urls")),  # Updated
    path("health/", health, name="health"),
    
    # the 'api-root' from django rest-frameworks default router
    re_path(r"^$", RedirectView.as_view(url=reverse_lazy("api-root"), permanent=False)),
] 


urlpatterns += django_urls + swagger_urls
# if settings.DEBUG:
#     urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
