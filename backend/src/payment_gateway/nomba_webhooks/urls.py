from django.urls import path

from .views import NombaWebhookView

app_name = "nomba_webhooks"

urlpatterns = [
    path("webhook/", NombaWebhookView.as_view(), name="webhook"),
]
