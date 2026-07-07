from __future__ import annotations

from django.conf import settings

from src.lib.clients.nomba import NombaClient


def build_client(organization=None, *, access_token: str | None = None) -> NombaClient:
    """Build a Nomba client using platform-level credentials.

    The `organization` argument is kept for backwards compatibility with
    existing adapter signatures but is no longer used to resolve credentials.
    """
    return NombaClient(
        client_id=settings.NOMBA_CLIENT_ID or None,
        client_secret=settings.NOMBA_CLIENT_SECRET or None,
        account_id=settings.NOMBA_ACCOUNT_ID or None,
        base_url=settings.NOMBA_BASE_URL,
        access_token=access_token,
    )
