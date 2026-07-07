from __future__ import annotations

from ._base import build_client


class CheckoutIntegration:
    def __init__(self, organization, *, access_token: str | None = None):
        self.organization = organization
        self.client = build_client(organization, access_token=access_token)

    def create_checkout_order(self, payload: dict):
        return self.client.create_checkout_order(payload)

    def cancel_checkout_order(self, order_reference: str):
        return self.client.cancel_checkout_order(order_reference)

    def refund_checkout_order(self, payload: dict):
        return self.client.refund_checkout_order(payload)

    def charge_tokenized_card(self, payload: dict):
        return self.client.charge_tokenized_card(payload)

    def verify_transaction(
        self, *, order_reference: str | None = None, transaction_ref: str | None = None
    ):
        return self.client.verify_transaction(
            order_reference=order_reference, transaction_ref=transaction_ref
        )

    def fetch_checkout_transaction(self, *, id_type: str, id: str):
        return self.client.fetch_checkout_transaction(id_type=id_type, id=id)

    def fetch_checkout_transaction_details(self, payload: dict):
        return self.client.fetch_checkout_transaction_details(payload)

    def cancel_checkout_transaction(self, payload: dict):
        return self.client.cancel_checkout_transaction(payload)

    def fetch_checkout_flash_account_number(self, order_reference: str):
        return self.client.fetch_checkout_flash_account_number(order_reference)

    def get_order_details(self, order_reference: str):
        return self.client.get_order_details(order_reference)
