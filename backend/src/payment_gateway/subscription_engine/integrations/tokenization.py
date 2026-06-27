from __future__ import annotations

from ._base import build_client


class TokenizationIntegration:
    def __init__(self, organization, *, access_token: str | None = None):
        self.organization = organization
        self.client = build_client(organization, access_token=access_token)

    def submit_customer_card_details(self, payload: dict):
        return self.client.submit_customer_card_details(payload)

    def submit_customer_card_otp(self, payload: dict):
        return self.client.submit_customer_card_otp(payload)

    def request_otp_before_saving_card(self, payload: dict):
        return self.client.request_otp_before_saving_card(payload)

    def get_user_saved_cards(self, order_reference: str, *, otp: str):
        return self.client.get_user_saved_cards(order_reference, otp=otp)

