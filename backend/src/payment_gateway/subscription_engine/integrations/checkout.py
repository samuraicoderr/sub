from __future__ import annotations

from ._base import build_client


class CheckoutIntegration:
    def __init__(self, organization, *, access_token: str | None = None):
        self.organization = organization
        self.client = build_client(organization, access_token=access_token)

    def fetch_checkout_transaction_details(self, payload: dict):
        return self.client.fetch_checkout_transaction_details(payload)

    def cancel_checkout_transaction(self, payload: dict):
        return self.client.cancel_checkout_transaction(payload)

    def fetch_checkout_flash_account_number(self, order_reference: str):
        return self.client.fetch_checkout_flash_account_number(order_reference)

    def get_order_details(self, order_reference: str):
        return self.client.get_order_details(order_reference)

