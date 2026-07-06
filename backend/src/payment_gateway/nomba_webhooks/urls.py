from rest_framework.routers import SimpleRouter

from .views import NombaWebhookViewSet

app_name = "nomba_webhooks"

nomba_webhooks_router = SimpleRouter()
nomba_webhooks_router.register(
    r"nomba",
    NombaWebhookViewSet,
    basename="nomba-webhooks",
)

urlpatterns = nomba_webhooks_router.urls
