import os

STRIPE_DEBUG = os.getenv("STRIPE_DEBUG", "True") == "True"
STRIPE_TEST_PUBLISHABLE_KEY = os.getenv("STRIPE_TEST_PUBLISHABLE_KEY", "")
STRIPE_TEST_SECRET_KEY = os.getenv("STRIPE_TEST_SECRET_KEY", "")
STRIPE_PROD_PUBLISHABLE_KEY = os.getenv("STRIPE_PROD_PUBLISHABLE_KEY", "")
STRIPE_PROD_SECRET_KEY = os.getenv("STRIPE_PROD_SECRET_KEY", "")
STRIPE_WEBHOOK_KEY = os.getenv("STRIPE_WEBHOOK_KEY")

if STRIPE_DEBUG:
    STRIPE_PUBLISHABLE_KEY = STRIPE_TEST_PUBLISHABLE_KEY
    STRIPE_SECRET_KEY = STRIPE_TEST_SECRET_KEY
else:
    STRIPE_PUBLISHABLE_KEY = STRIPE_PROD_PUBLISHABLE_KEY
    STRIPE_SECRET_KEY = STRIPE_PROD_SECRET_KEY


CHECKOUT_SUCCESS_URL = os.getenv("CHECKOUT_SUCCESS_URL")

ECART_API_ID = os.getenv("ECART_API_ID", "")
PAYSTACK_SECRET = os.getenv("PAYSTACK_SECRET")

# Nomba platform credentials. Sub owns the Nomba relationship;
# individual organizations no longer supply their own keys.
NOMBA_BASE_URL = os.getenv("NOMBA_BASE_URL", "https://api.nomba.com")
NOMBA_CLIENT_ID = os.getenv("NOMBA_CLIENT_ID", "")
NOMBA_CLIENT_SECRET = os.getenv("NOMBA_CLIENT_SECRET", "")
NOMBA_ACCOUNT_ID = os.getenv("NOMBA_ACCOUNT_ID", "")

# Nomba webhook receiver configuration.
NOMBA_WEBHOOK_SECRET = os.getenv("NOMBA_WEBHOOK_SECRET", "")
NOMBA_WEBHOOK_IPS = os.getenv("NOMBA_WEBHOOK_IPS", "").split(",")
NOMBA_WEBHOOK_IPS = [ip.strip() for ip in NOMBA_WEBHOOK_IPS if ip.strip()]
