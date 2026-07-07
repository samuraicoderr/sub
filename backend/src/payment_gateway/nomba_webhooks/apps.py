from django.apps import AppConfig


class NombaWebhooksConfig(AppConfig):
    default_auto_field = "django.db.models.AutoField"
    name = "src.payment_gateway.nomba_webhooks"
    label = "nomba_webhooks"
