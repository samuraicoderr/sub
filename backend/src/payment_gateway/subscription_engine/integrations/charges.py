from __future__ import annotations

from ._base import build_client


class ChargesIntegration:
    def __init__(self, organization, *, access_token: str | None = None):
        self.organization = organization
        self.client = build_client(organization, access_token=access_token)

    def submit_customer_card_details(self, payload: dict):
        return self.client.submit_customer_card_details(payload)

    def submit_customer_card_otp(self, payload: dict):
        return self.client.submit_customer_card_otp(payload)

    def get_user_saved_cards(self, order_reference: str, *, otp: str):
        return self.client.get_user_saved_cards(order_reference, otp=otp)

    def request_otp_before_saving_card(self, payload: dict):
        return self.client.request_otp_before_saving_card(payload)

    def fetch_checkout_transaction_details(self, payload: dict):
        return self.client.fetch_checkout_transaction_details(payload)

    def cancel_checkout_transaction(self, payload: dict):
        return self.client.cancel_checkout_transaction(payload)

    def fetch_checkout_flash_account_number(self, order_reference: str):
        return self.client.fetch_checkout_flash_account_number(order_reference)

    def get_order_details(self, order_reference: str):
        return self.client.get_order_details(order_reference)

    def transfer_to_bank(self, payload: dict, *, sub_account_id: str | None = None):
        return self.client.transfer_to_bank(payload, sub_account_id=sub_account_id)
