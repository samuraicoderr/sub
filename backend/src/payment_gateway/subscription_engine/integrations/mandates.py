from __future__ import annotations

from ._base import build_client


class MandatesIntegration:
    def __init__(self, organization, *, access_token: str | None = None):
        self.organization = organization
        self.client = build_client(organization, access_token=access_token)

    def create_direct_debit(self, payload: dict):
        return self.client.create_direct_debit(payload)

    def debit_mandate(self, payload: dict):
        return self.client.debit_mandate(payload)

    def check_direct_debit_status(self, mandate_id: str):
        return self.client.check_direct_debit_status(mandate_id)

    def list_direct_debit_mandates(self, *, page: int = 0, page_size: int = 20, **filters):
        return self.client.list_direct_debit_mandates(page=page, page_size=page_size, **filters)

    def update_direct_debit_status(self, payload: dict):
        return self.client.update_direct_debit_status(payload)

