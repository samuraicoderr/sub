from __future__ import annotations

from src.lib.clients.nomba import NombaClient


def build_client(organization, *, access_token: str | None = None) -> NombaClient:
    return NombaClient(
        client_id=organization.nomba_client_id or None,
        client_secret=organization.nomba_client_secret or None,
        account_id=str(organization.nomba_account_id) if organization.nomba_account_id else None,
        access_token=access_token,
    )

