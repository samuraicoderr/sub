import os


REDIS_URL = os.getenv("REDIS_URL", "redis://redis:6379")
FAIL_IF_REDIS_IS_NOT_AVAILABLE = (
	os.getenv("FAIL_IF_REDIS_IS_NOT_AVAILABLE", "True") == "True"
)

try:
	import redis as _redis

	_client = _redis.from_url(REDIS_URL)
	_client.ping()
	_REDIS_AVAILABLE = True
except Exception as exc:
	_REDIS_AVAILABLE = False
	if FAIL_IF_REDIS_IS_NOT_AVAILABLE:
		raise RuntimeError(
			"Redis is not available and "
			"FAIL_IF_REDIS_IS_NOT_AVAILABLE=True. "
			f"Error: {exc}"
		) from exc


BROKER_URL = REDIS_URL if _REDIS_AVAILABLE else "memory://"
CELERY_RESULT_BACKEND = REDIS_URL if _REDIS_AVAILABLE else "django-db"

CHANNEL_LAYERS = (
	{
		"default": {
			"BACKEND": "channels_redis.core.RedisChannelLayer",
			"CONFIG": {"hosts": [REDIS_URL + "/1"]},
		}
	}
	if _REDIS_AVAILABLE
	else {
		"default": {
			"BACKEND": "channels.layers.InMemoryChannelLayer",
		}
	}
)


CELERY_ACCEPT_CONTENT = ["application/json"]
CELERY_TASK_SERIALIZER = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE = "UTC"
CELERY_ENABLE_UTC = True

# Default queue for all subscription-engine tasks.
CELERY_TASK_DEFAULT_QUEUE = "subscriptions"
CELERY_TASK_DEFAULT_ROUTING_KEY = "subscriptions"

# Static beat schedule. django-celery-beat is installed and can override these
# per-organization via the Django admin if needed.
CELERY_BEAT_SCHEDULE = {
    "renew-subscriptions": {
        "task": "src.payment_gateway.subscription_engine.tasks.renew_subscriptions",
        "schedule": 60 * 15,  # every 15 minutes
    },
    "execute-dunning": {
        "task": "src.payment_gateway.subscription_engine.tasks.execute_dunning",
        "schedule": 60 * 5,  # every 5 minutes
    },
    "dispatch-webhooks": {
        "task": "src.payment_gateway.subscription_engine.tasks.dispatch_webhooks",
        "schedule": 60,  # every minute
    },
    "expire-incomplete-subscriptions": {
        "task": "src.payment_gateway.subscription_engine.tasks.expire_incomplete_subscriptions",
        "schedule": 60 * 60,  # every hour
    },
}
