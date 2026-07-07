from __future__ import annotations

import base64
import hashlib
import hmac
import json
from unittest.mock import MagicMock

from django.test import SimpleTestCase, override_settings

from src.payment_gateway.nomba_webhooks.views import NombaWebhookViewSet


class NombaWebhookSignatureTests(SimpleTestCase):
    def setUp(self):
        self.view = NombaWebhookViewSet()
        self.secret = "NombaHackathon2026"
        self.timestamp = "2025-09-29T10:51:44Z"
        self.payload = {
            "event_type": "payment_success",
            "requestId": "45f2dc2d-d559-4773-bba3-2d5ec17b2e20",
            "data": {
                "merchant": {
                    "walletId": "6756ff80aafe04a795f18b38",
                    "walletBalance": 6052,
                    "userId": "b7b10e81-e57d-41d0-8fdc-f4e23a132bbf",
                },
                "terminal": {},
                "transaction": {
                    "transactionId": "API-VACT_TRA-B7B10-0435b274-807a-4bc7-8abe-9dbb4548fd7a",
                    "type": "vact_transfer",
                    "time": "2025-09-29T10:51:44Z",
                    "responseCode": "",
                },
            },
        }

    def _make_signature(self, payload: dict, secret: str, timestamp: str) -> str:
        data = payload.get("data") or {}
        merchant = data.get("merchant") or {}
        transaction = data.get("transaction") or {}

        hashing_payload = (
            f"{payload.get('event_type', '')}:{payload.get('requestId', '')}:"
            f"{merchant.get('userId', '')}:{merchant.get('walletId', '')}:"
            f"{transaction.get('transactionId', '')}:{transaction.get('type', '')}:"
            f"{transaction.get('time', '')}:{transaction.get('responseCode', '')}:"
            f"{timestamp}"
        )
        digest = hmac.new(
            secret.encode(), hashing_payload.encode(), hashlib.sha256
        ).digest()
        return base64.b64encode(digest).decode()

    def test_compute_signature_matches_nomba_docs_example(self):
        """The signing algorithm must match Nomba's documented HMAC-SHA256 format."""
        expected = "Kt9095hQxfgmVbx6iz7G2tPhHdbdXgLlyY/mf35sptw="
        computed = self.view._compute_signature(
            self.payload, "HkatexKDZg7CLWy96q5sfrVHSvtoz92B", self.timestamp
        )
        self.assertEqual(computed.lower(), expected.lower())

    def test_authorized_accepts_valid_signature(self):
        request = MagicMock()
        request.body = json.dumps(self.payload).encode()
        request.headers = {
            "nomba-signature": self._make_signature(
                self.payload, self.secret, self.timestamp
            ),
            "nomba-timestamp": self.timestamp,
        }

        with override_settings(NOMBA_WEBHOOK_SECRET=self.secret):
            self.assertTrue(self.view._authorized(request))

    def test_authorized_rejects_invalid_signature(self):
        request = MagicMock()
        request.body = json.dumps(self.payload).encode()
        request.headers = {
            "nomba-signature": "invalid-signature",
            "nomba-timestamp": self.timestamp,
        }

        with override_settings(NOMBA_WEBHOOK_SECRET=self.secret):
            self.assertFalse(self.view._authorized(request))

    def test_authorized_rejects_missing_signature_header(self):
        request = MagicMock()
        request.body = json.dumps(self.payload).encode()
        request.headers = {"nomba-timestamp": self.timestamp}

        with override_settings(NOMBA_WEBHOOK_SECRET=self.secret):
            self.assertFalse(self.view._authorized(request))

    def test_authorized_rejects_missing_timestamp_header(self):
        request = MagicMock()
        request.body = json.dumps(self.payload).encode()
        request.headers = {
            "nomba-signature": self._make_signature(
                self.payload, self.secret, self.timestamp
            ),
        }

        with override_settings(NOMBA_WEBHOOK_SECRET=self.secret):
            self.assertFalse(self.view._authorized(request))

    def test_authorized_uses_configured_signature_header_name(self):
        custom_header = "x-custom-signature"
        request = MagicMock()
        request.body = json.dumps(self.payload).encode()
        request.headers = {
            custom_header: self._make_signature(
                self.payload, self.secret, self.timestamp
            ),
            "nomba-timestamp": self.timestamp,
        }

        with override_settings(
            NOMBA_WEBHOOK_SECRET=self.secret, NOMBA_WEBHOOK_SIGNATURE=custom_header
        ):
            self.assertTrue(self.view._authorized(request))

    def test_authorized_rejects_when_signature_header_name_mismatch(self):
        request = MagicMock()
        request.body = json.dumps(self.payload).encode()
        request.headers = {
            "nomba-signature": self._make_signature(
                self.payload, self.secret, self.timestamp
            ),
            "nomba-timestamp": self.timestamp,
        }

        with override_settings(
            NOMBA_WEBHOOK_SECRET=self.secret,
            NOMBA_WEBHOOK_SIGNATURE="x-other-signature",
        ):
            self.assertFalse(self.view._authorized(request))

    @override_settings(DEBUG=True, NOMBA_WEBHOOK_SECRET=None, NOMBA_WEBHOOK_IPS=[])
    def test_authorized_accepts_in_debug_when_no_config(self):
        request = MagicMock()
        request.body = b"{}"
        request.headers = {}
        self.assertTrue(self.view._authorized(request))

    def test_response_code_null_is_normalized_to_empty_string(self):
        payload = json.loads(json.dumps(self.payload))
        payload["data"]["transaction"]["responseCode"] = "null"

        expected_without_null = self._make_signature(
            self.payload, self.secret, self.timestamp
        )
        computed = self.view._compute_signature(payload, self.secret, self.timestamp)
        self.assertEqual(computed.lower(), expected_without_null.lower())
