# Nombapay — Product Requirements Document

**Version:** 1.1  
**Status:** Draft  
**Product:** Nombapay — Managed Subscriptions Engine on Nomba  
**Audience:** Engineering, Product, Hackathon Judges

---

## 1. Executive Summary

Nomba exposes mature payment primitives (Checkout, Tokenised Cards, Charge API, Transfers, Debit Mandates) but ships no managed subscriptions layer. Downstream product teams repeatedly rebuild recurring billing from scratch — an expensive, error-prone duplication of effort.

**Nombapay** is a developer-first subscriptions infrastructure platform that abstracts all of that complexity. It provides a complete, production-grade recurring billing engine on top of Nomba's primitives, exposing clean APIs that downstream teams can integrate against in hours, not months.

---

## 2. Problem Statement

| Problem | Impact |
|---|---|
| No managed subscriptions layer on Nomba | Every team rebuilds billing from scratch |
| No standard dunning / retry logic | Failed payments silently churn customers |
| No state machine for subscription lifecycle | Inconsistent subscription states across systems |
| No proration support | Difficult to handle mid-cycle plan changes |
| No tenant isolation for multi-product companies | Billing logic bleeds across products |

---

## 3. Goals & Non-Goals

### Goals

- Ship a production-grade subscriptions engine on top of Nomba's payment primitives.
- Provide downstream developers with clean, versioned REST APIs they can integrate in a single sprint.
- Implement a complete, explicit subscription state machine.
- Build sophisticated dunning and payment recovery logic.
- Support multi-organization (multi-tenant) deployments with strict isolation.
- Deliver a customer self-service portal for subscription management.
- Emit granular webhook events so downstream systems can react to billing state changes.

### Non-Goals

- We are **not** building a generic payment processor.
- We are **not** building accounting or invoicing software beyond billing records.
- We are **not** building analytics or reporting SaaS.
- We are **not** replacing Nomba — we sit on top of it.
- We are **not** building banking or financial infrastructure.

---

## 4. Users & Personas

### Primary: Downstream Developer (API Consumer)
A software engineer at a product company (e.g., a SaaS, marketplace, or fintech) integrating Nombapay into their platform to handle recurring billing for their end users.

**Needs:**
- Predictable, versioned API endpoints
- Clear error codes and webhook payloads
- Sandbox environment for testing without real charges
- API key management and IP whitelisting

### Secondary: Organization Admin / Billing Manager
An operator inside a product company who configures plans, views revenue, manages API keys, and monitors subscription health.

**Needs:**
- Dashboard to create and manage plans
- Visibility into failed payments and dunning state
- Audit log access

### Tertiary: End Customer (Self-Service Portal)
The end user of a downstream product who wants to view, change, or cancel their subscription.

**Needs:**
- Portal to view current plan and billing history
- Ability to update payment method
- Ability to cancel or change plan

---

## 5. Core Entities

All entities are scoped to an **Organization**. Cross-organization access is strictly forbidden.

### 5.1 Customer
The billable end-user. Created by downstream systems via API.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | Internal identifier |
| `organization` | FK → Organization | Tenant scope |
| `external_id` | String | Downstream system's user ID |
| `email` | String | For communication and receipts |
| `name` | String | Display name |
| `metadata` | JSON | Arbitrary downstream data |
| `created_at` | DateTime | |

### 5.2 Plan
Defines what is being sold and its pricing structure.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | Tenant scope |
| `name` | String | e.g. "Pro Monthly" |
| `amount` | Integer | In kobo (smallest currency unit) |
| `currency` | String | e.g. "NGN" |
| `interval` | Enum | `monthly`, `annual`, `weekly`, `custom` |
| `interval_count` | Integer | For custom intervals |
| `trial_period_days` | Integer | 0 = no trial |
| `is_active` | Boolean | Soft-disable without deleting |
| `metadata` | JSON | |

### 5.3 Subscription
The central entity. The contract between a Customer and a Plan. **The state machine lives here.**

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `customer` | FK → Customer | |
| `plan` | FK → Plan | |
| `status` | Enum | See state machine section |
| `current_period_start` | DateTime | |
| `current_period_end` | DateTime | |
| `trial_start` | DateTime | Nullable |
| `trial_end` | DateTime | Nullable |
| `canceled_at` | DateTime | Nullable |
| `cancel_at_period_end` | Boolean | Graceful cancel flag |
| `payment_method` | FK → PaymentMethod | Active instrument |
| `idempotency_key` | String | Unique per creation attempt |
| `metadata` | JSON | |

### 5.4 Invoice
Financial record of what is owed per billing cycle.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `subscription` | FK → Subscription | |
| `customer` | FK → Customer | |
| `amount_due` | Integer | Kobo |
| `amount_paid` | Integer | Kobo |
| `status` | Enum | `draft`, `open`, `paid`, `void`, `uncollectible` |
| `due_date` | DateTime | |
| `paid_at` | DateTime | Nullable |
| `period_start` | DateTime | |
| `period_end` | DateTime | |
| `proration_amount` | Integer | Kobo, 0 if no proration |
| `idempotency_key` | String | |

### 5.5 Payment
Outcome record of every charge attempt against an Invoice.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `invoice` | FK → Invoice | |
| `payment_method` | FK → PaymentMethod | |
| `amount` | Integer | Kobo |
| `status` | Enum | `pending`, `succeeded`, `failed` |
| `nomba_reference` | String | Nomba's transaction reference |
| `failure_code` | String | Nullable |
| `failure_message` | String | Nullable |
| `paid_at` | DateTime | Nullable |
| `idempotency_key` | String | |

### 5.6 PaymentMethod
A stored, tokenised payment instrument linked to a Customer.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `customer` | FK → Customer | |
| `type` | Enum | `card`, `bank_debit`, `mandate` |
| `nomba_token` | String | Tokenised instrument from Nomba |
| `last4` | String | Display only |
| `expiry_month` | String | For cards |
| `expiry_year` | String | For cards |
| `is_default` | Boolean | |
| `is_active` | Boolean | |

### 5.7 DunningAttempt
Drives retry and recovery logic after a failed payment.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `invoice` | FK → Invoice | |
| `subscription` | FK → Subscription | |
| `attempt_number` | Integer | 1-indexed |
| `status` | Enum | `pending`, `succeeded`, `failed`, `abandoned` |
| `scheduled_at` | DateTime | When retry is planned |
| `attempted_at` | DateTime | Nullable |
| `payment` | FK → Payment | Nullable (set on attempt) |
| `next_attempt_at` | DateTime | Nullable |

### 5.8 Entitlement
Enforces what the customer can access based on their active subscription.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `customer` | FK → Customer | |
| `subscription` | FK → Subscription | |
| `feature_key` | String | e.g. `api_access`, `seats:10` |
| `is_active` | Boolean | |
| `valid_until` | DateTime | |

### 5.9 AuditLog
Immutable event trail for compliance and debugging.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `actor` | FK → User (nullable) | System actions have null actor |
| `event_type` | String | e.g. `subscription.canceled` |
| `entity_type` | String | e.g. `Subscription` |
| `entity_id` | UUID | |
| `payload` | JSON | Full snapshot of state change |
| `ip_address` | String | |
| `created_at` | DateTime | Immutable |

### 5.10 WebhookEvent
Outbound domain event with retry tracking.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `event_type` | String | e.g. `subscription.activated` |
| `payload` | JSON | Canonical event payload |
| `endpoint_url` | String | Delivery target |
| `status` | Enum | `pending`, `delivered`, `failed` |
| `attempt_count` | Integer | |
| `last_attempted_at` | DateTime | Nullable |
| `next_retry_at` | DateTime | Nullable |
| `delivered_at` | DateTime | Nullable |
| `response_status_code` | Integer | Nullable |
| `signature` | String | HMAC-SHA256 of payload |

### 5.11 Coupon
Discount entity for promotional pricing.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `organization` | FK → Organization | |
| `code` | String | Unique per org |
| `discount_type` | Enum | `percentage`, `fixed` |
| `discount_value` | Integer | Percentage (0-100) or kobo amount |
| `max_redemptions` | Integer | Nullable (unlimited if null) |
| `times_redeemed` | Integer | |
| `valid_until` | DateTime | Nullable |
| `is_active` | Boolean | |

---

## 6. Subscription State Machine

The state machine is the heart of the product. States are explicit; transitions are validated in service classes and never inferred from boolean flags.

### 6.1 States

| State | Meaning |
|---|---|
| `trialing` | Customer is in a free trial period; no charge yet |
| `active` | Subscription is paid and in good standing |
| `past_due` | Latest invoice payment failed; dunning in progress |
| `unpaid` | Dunning exhausted; subscription suspended but not canceled |
| `canceled` | Subscription has been terminated |
| `incomplete` | Initial payment attempt failed; awaiting customer action |
| `incomplete_expired` | `incomplete` for more than 23 hours; auto-expired |
| `paused` | (Future) Subscription temporarily paused by customer |

### 6.2 Transition Map

```
                    ┌─────────────────────────────────────────────┐
                    │                                             │
  [Created] ──► trialing ──────────────────────────────────────► canceled
                    │                                             ▲
                    ▼                                             │
              incomplete ──► incomplete_expired                   │
                    │                                             │
                    ▼                                             │
               active ─────────────────────────────────────────► │
                 │  ▲                                             │
                 │  │ (payment recovered)                         │
                 ▼  │                                             │
              past_due ────────────────────────────────────────► │
                 │                                               │
                 ▼                                               │
              unpaid ──────────────────────────────────────────► │
```

### 6.3 Allowed Transitions

| From | To | Trigger |
|---|---|---|
| `trialing` | `active` | Trial ends; initial charge succeeds |
| `trialing` | `canceled` | Customer cancels during trial |
| `trialing` | `past_due` | Trial ends; initial charge fails |
| `incomplete` | `active` | Customer completes payment |
| `incomplete` | `incomplete_expired` | 23-hour timeout |
| `active` | `past_due` | Renewal charge fails |
| `active` | `canceled` | Customer or operator cancels |
| `past_due` | `active` | Dunning payment succeeds |
| `past_due` | `unpaid` | Dunning exhausted |
| `past_due` | `canceled` | Operator or customer cancels |
| `unpaid` | `active` | Customer updates payment method and retries |
| `unpaid` | `canceled` | Operator cancels |

Illegal transitions raise a `ValidationError` with an explicit message. State changes are never silent.

---

## 7. Dunning & Payment Recovery

Dunning sophistication is a primary judging criterion.

### 7.1 Dunning Philosophy
A single failed charge must never silently terminate a subscription. Nombapay implements a configurable, deterministic retry schedule that gives customers time to resolve payment issues.

### 7.2 Default Retry Schedule

| Attempt | Delay After Failure | Subscription Status |
|---|---|---|
| 1 (initial failure) | Immediate | `past_due` |
| 2 | +3 days | `past_due` |
| 3 | +5 days | `past_due` |
| 4 | +7 days | `past_due` |
| Final (exhausted) | — | `unpaid` |

Organizations can configure their own retry intervals via organization settings.

### 7.3 Recovery Actions
At each retry, the `DunningService` will:
1. Create a `DunningAttempt` record with `status=pending`.
2. Invoke `PaymentRetryService` to attempt a charge via Nomba.
3. On success: mark invoice `paid`, transition subscription to `active`, fire `invoice.payment_succeeded` and `subscription.reactivated` webhook events.
4. On failure: mark the `DunningAttempt` as `failed`, schedule the next attempt.
5. On exhaustion: transition subscription to `unpaid`, fire `subscription.payment_failed_final` webhook.

### 7.4 Customer Notification Events
The following webhook events trigger downstream notification flows:

- `invoice.payment_failed` — on each failed attempt
- `subscription.trial_will_end` — 3 days before trial expires
- `subscription.past_due` — on first payment failure
- `subscription.unpaid` — dunning exhausted
- `subscription.reactivated` — payment recovered

---

## 8. Proration

When a customer changes plans mid-cycle, Nombapay calculates the unused value of the current plan and credits or charges the difference.

### 8.1 Proration Formula

```
days_remaining = (period_end - change_date).days
days_in_period = (period_end - period_start).days

credit = current_plan.amount × (days_remaining / days_in_period)
charge = new_plan.amount × (days_remaining / days_in_period)

proration_amount = charge - credit
```

A positive `proration_amount` generates an immediate invoice for the difference. A negative `proration_amount` is applied as a credit to the next invoice.

### 8.2 Proration Modes
- `immediate` — Generate and charge a proration invoice now (default).
- `next_cycle` — Apply the proration as a credit/debit at next renewal.
- `none` — No proration; full new plan price applies at next cycle.

---

## 9. API Design

Versioned under `/api/v1/`. All endpoints require an API key (`Authorization: Bearer sk_live_...` or `sk_sandbox_...`).

### 9.1 Authentication & Multi-Tenancy

Every request is authenticated via API key. The key resolves to an Organization and an environment (live or sandbox). All downstream queries are automatically scoped to that Organization.

Requests also validate:
- Key validity and active status
- Environment match
- Organization active status
- IP whitelist rules (if configured)

### 9.2 Core Endpoints

#### Customers

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/customers/` | Create a customer |
| `GET` | `/api/v1/customers/` | List customers (paginated) |
| `GET` | `/api/v1/customers/{id}/` | Retrieve a customer |
| `PATCH` | `/api/v1/customers/{id}/` | Update customer metadata |
| `DELETE` | `/api/v1/customers/{id}/` | Soft-delete customer |

#### Plans

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/plans/` | Create a plan |
| `GET` | `/api/v1/plans/` | List plans |
| `GET` | `/api/v1/plans/{id}/` | Retrieve a plan |
| `PATCH` | `/api/v1/plans/{id}/` | Update plan (non-price fields) |
| `DELETE` | `/api/v1/plans/{id}/` | Deactivate a plan |

#### Subscriptions

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/subscriptions/` | Create a subscription |
| `GET` | `/api/v1/subscriptions/` | List subscriptions |
| `GET` | `/api/v1/subscriptions/{id}/` | Retrieve a subscription |
| `POST` | `/api/v1/subscriptions/{id}/cancel/` | Cancel a subscription |
| `POST` | `/api/v1/subscriptions/{id}/change-plan/` | Change plan (with proration) |
| `POST` | `/api/v1/subscriptions/{id}/reactivate/` | Reactivate an unpaid subscription |
| `POST` | `/api/v1/subscriptions/{id}/pause/` | Pause (future) |

#### Invoices

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/invoices/` | List invoices |
| `GET` | `/api/v1/invoices/{id}/` | Retrieve an invoice |
| `POST` | `/api/v1/invoices/{id}/void/` | Void an invoice |
| `POST` | `/api/v1/invoices/{id}/pay/` | Manually trigger payment |

#### Payment Methods

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/customers/{id}/payment-methods/` | Attach a tokenised payment method |
| `GET` | `/api/v1/customers/{id}/payment-methods/` | List payment methods |
| `DELETE` | `/api/v1/customers/{id}/payment-methods/{pm_id}/` | Detach a payment method |
| `POST` | `/api/v1/customers/{id}/payment-methods/{pm_id}/set-default/` | Set default |

#### Webhooks (Downstream Configuration)

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/webhooks/endpoints/` | Register a webhook endpoint |
| `GET` | `/api/v1/webhooks/endpoints/` | List endpoints |
| `DELETE` | `/api/v1/webhooks/endpoints/{id}/` | Remove endpoint |
| `GET` | `/api/v1/webhooks/events/` | List webhook event history |
| `POST` | `/api/v1/webhooks/events/{id}/retry/` | Manually retry delivery |

#### Coupons

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/coupons/` | Create a coupon |
| `GET` | `/api/v1/coupons/` | List coupons |
| `POST` | `/api/v1/subscriptions/{id}/apply-coupon/` | Apply coupon to subscription |

### 9.3 API Response Standard

All responses follow a consistent envelope:

```json
{
  "id": "sub_01J...",
  "object": "subscription",
  "status": "active",
  "customer": "cus_01J...",
  "plan": "plan_01J...",
  "current_period_start": "2025-06-01T00:00:00Z",
  "current_period_end": "2025-07-01T00:00:00Z",
  "created_at": "2025-06-01T09:00:00Z"
}
```

Error responses:

```json
{
  "error": {
    "code": "subscription_not_cancelable",
    "message": "Subscription cannot be canceled from current state: canceled.",
    "param": null
  }
}
```

Pagination:

```json
{
  "object": "list",
  "data": [...],
  "has_more": true,
  "next_cursor": "cur_01J..."
}
```

### 9.4 Idempotency

All mutating endpoints accept an `Idempotency-Key` header. Repeated requests with the same key return the cached response without re-executing the operation. Keys expire after 24 hours.

---

## 10. Webhook Events

Every meaningful domain event emits a `WebhookEvent`. Events are stored before dispatch. Delivery is retried with exponential backoff. Payloads are signed with HMAC-SHA256.

### 10.1 Event Catalog

| Event | Trigger |
|---|---|
| `customer.created` | New customer created |
| `plan.created` | New plan created |
| `subscription.created` | New subscription created |
| `subscription.trialing` | Subscription entered trial |
| `subscription.activated` | Subscription became active |
| `subscription.past_due` | First payment failure |
| `subscription.unpaid` | Dunning exhausted |
| `subscription.canceled` | Subscription canceled |
| `subscription.reactivated` | Subscription recovered from past_due/unpaid |
| `subscription.trial_will_end` | 3 days before trial end |
| `subscription.plan_changed` | Plan change applied |
| `invoice.created` | New invoice generated |
| `invoice.paid` | Invoice fully paid |
| `invoice.payment_failed` | Charge attempt failed |
| `invoice.voided` | Invoice voided |
| `payment.succeeded` | Charge succeeded |
| `payment.failed` | Charge failed |
| `dunning.attempt_scheduled` | Retry scheduled |
| `dunning.attempt_failed` | Retry attempt failed |
| `dunning.exhausted` | All retries failed |

### 10.2 Webhook Payload Structure

```json
{
  "id": "evt_01J...",
  "object": "event",
  "type": "subscription.activated",
  "created": "2025-06-01T09:00:00Z",
  "organization": "org_01J...",
  "data": {
    "object": { ... }
  }
}
```

### 10.3 Signature Verification

```
Nombapay-Signature: t=1717228800,v1=<hmac_sha256_hex>
```

Downstream systems must verify the signature using their webhook secret.

---

## 11. Customer Self-Service Portal

The portal is delivered as a Next.js frontend, embeddable or hosted standalone.

### 11.1 Features

| Feature | Description |
|---|---|
| **Subscription overview** | Current plan, status, next billing date, amount |
| **Billing history** | Paginated list of invoices with PDF download |
| **Payment method management** | Add, remove, set default payment method |
| **Plan change** | Upgrade or downgrade with proration preview |
| **Cancel subscription** | Immediate or at period end |
| **Reactivate subscription** | From `unpaid` or `canceled` state |
| **Coupon redemption** | Apply discount codes |

### 11.2 Portal Access

Organizations embed the portal via a signed session token:

```
POST /api/v1/portal/sessions/
{
  "customer": "cus_01J..."
}

Response:
{
  "url": "https://portal.nombapay.io/s/pss_01J...",
  "expires_at": "2025-06-01T10:00:00Z"
}
```

The session is short-lived (1 hour) and scoped to a single customer.

---

## 12. Nomba Integration Layer

### 12.1 Reference Documentation

The full Nomba API reference has been downloaded and lives at:

```
.docs/
├── readme.md
└── nomba-docs/
    ├── accounts/
    │   ├── fetch_parent_account_balance.md
    │   ├── fetch_parent_account_details.md
    │   ├── fetch_sub_account_balance.md
    │   ├── fetch_sub_account_details.md
    │   ├── fetch_terminals_assigned_to_a_sub_account.md
    │   └── fetch_terminals_assigned_to_the_parent_account.md
    ├── authenticate/
    │   ├── obtain_access_token.md
    │   ├── refresh_an_expired_token.md
    │   └── revoke_an_access_token.md
    ├── charge/
    │   ├── cancel_checkout_transaction.md
    │   ├── fetch_checkout_flash_account_number_for_transfer_payment.md
    │   ├── fetch_checkout_transaction_details.md
    │   ├── get_order_details_based_on_the_generated_order_reference.md
    │   ├── get_user_saved_cards.md
    │   ├── request_otp_before_saving_a_users_card.md
    │   ├── request_otp_before_saving_a_users_code.md
    │   ├── request_otp_to_validate_a_user_before_fetching_saved_cards.md
    │   ├── resend_otp_to_customers_phone.md
    │   ├── submit_customer_card_details.md
    │   ├── submit_customer_card_otp.md
    │   └── submit_user_otp.md
    ├── direct_debits/
    │   ├── check_direct_debit_status.md
    │   ├── create_direct_debit.md
    │   ├── debit_mandate.md
    │   ├── list_direct_debit_mandates.md
    │   └── update_direct_debit_status.md
    ├── traansactions/
    │   ├── fetch_credit_or_debit_transactions_on_the_parent_account.md
    │   ├── fetch_transactions_on_a_sub_account.md
    │   ├── fetch_transactions_on_the_parent_account.md
    │   ├── filter_parent_account_transactions.md
    │   └── filter_sub_account_transactions.md
    └── transfers/
        ├── bank_account_lookups.md
        ├── fetch_bank_codes_and_names.md
        ├── perform_bank_account_lookup.md
        ├── perform_bank_account_transfer_from_the_sub_account.md
        ├── perform_wallet_transfer_from_a_sub_account.md
        ├── perform_wallet_transfer_from_the_parent_account.md
        ├── transfer_between_accounts.md
        └── transfer_to_bank.md
```

**When implementing any Nomba API call, the corresponding `.docs/nomba-docs/<section>/<endpoint>.md` file is the authoritative reference.** Do not rely on training data or assumptions about Nomba's API shape — always read the doc file first.

### 12.2 Pure API Client

The Nomba HTTP client lives at:

```
backend/src/lib/clients/nomba.py
```

This is a **pure, reusable API client** — it knows nothing about Nombapay's domain models, services, or business logic. It is structured to be portable across projects. It covers the full surface of Nomba's API and maps directly to the docs in `.docs/nomba-docs/`:

```python
# backend/src/lib/clients/nomba.py

class NombaClient:
    """
    Pure HTTP client for the Nomba API.
    No domain logic. No Django models. Fully reusable.
    """

    # authenticate/
    def obtain_access_token(self, ...): ...
    def refresh_access_token(self, ...): ...
    def revoke_access_token(self, ...): ...

    # charge/
    def submit_customer_card_details(self, ...): ...
    def submit_customer_card_otp(self, ...): ...
    def get_user_saved_cards(self, ...): ...
    def request_otp_before_saving_card(self, ...): ...
    def fetch_checkout_transaction_details(self, ...): ...
    def cancel_checkout_transaction(self, ...): ...
    def fetch_checkout_flash_account_number(self, ...): ...
    def get_order_details(self, ...): ...

    # direct_debits/
    def create_direct_debit(self, ...): ...
    def debit_mandate(self, ...): ...
    def check_direct_debit_status(self, ...): ...
    def list_direct_debit_mandates(self, ...): ...
    def update_direct_debit_status(self, ...): ...

    # transfers/
    def perform_bank_account_lookup(self, ...): ...
    def fetch_bank_codes(self, ...): ...
    def transfer_to_bank(self, ...): ...
    def transfer_between_accounts(self, ...): ...
    def perform_wallet_transfer_from_parent(self, ...): ...
    def perform_wallet_transfer_from_sub_account(self, ...): ...

    # accounts/
    def fetch_parent_account_balance(self, ...): ...
    def fetch_parent_account_details(self, ...): ...
    def fetch_sub_account_balance(self, ...): ...
    def fetch_sub_account_details(self, ...): ...
```

### 12.3 Subscription Engine Integration Adapters

The `subscription_engine` consumes `NombaClient` through domain-specific adapter modules. These adapters translate between Nombapay's domain language and the raw Nomba API, and are the only place where `NombaClient` is imported inside the payment gateway:

```
backend/src/payment_gateway/subscription_engine/integrations/
    charges.py      # Card charge flows for subscription renewals and dunning
    checkout.py     # Checkout session creation for initial subscription setup
    mandates.py     # Direct debit mandate lifecycle management
    tokenization.py # Card save/OTP flows for PaymentMethod creation
```

### 12.4 Nomba API Sections Used by Subscription Engine

| Nomba Doc Section | Adapter Module | Usage in Nombapay |
|---|---|---|
| `authenticate/` | `NombaClient` (internal) | Token acquisition and refresh for all API calls |
| `charge/` | `charges.py`, `tokenization.py`, `checkout.py` | Initial checkout, card tokenization, recurring charges, OTP flows |
| `direct_debits/` | `mandates.py` | Bank debit mandate creation and status management |
| `transfers/` | _(future: refunds)_ | Bank account lookup, refund transfers |
| `accounts/` | _(future: reconciliation)_ | Balance checks, transaction history |
| `traansactions/` | _(future: reconciliation)_ | Transaction history for audit and reconciliation |

### 12.5 Integration Rules

- `NombaClient` (`src/lib/clients/nomba.py`) is pure — no Django imports, no models, no services.
- Domain adapters (`subscription_engine/integrations/`) are the only consumers of `NombaClient` within the payment gateway.
- Services (`subscription_engine/services/`) call adapters, never `NombaClient` directly.
- ViewSets call services, never adapters or `NombaClient` directly.
- All Nomba API shapes are implemented by reading `.docs/nomba-docs/` — never assumed from memory.
- Nomba errors are caught in adapters and re-raised as Nombapay domain exceptions before reaching services.
- All Nomba responses that result in a charge are logged to `AuditLog` with `nomba_reference` stored on the `Payment` record.

---

## 13. Multi-Tenancy Architecture

Multi-tenant cleanliness is a primary judging criterion.

### 13.1 Organization Model

```
User ◄──── OrganizationMembership ────► Organization
                   │
                   └─ role: owner | admin | developer | billing_manager | viewer
```

### 13.2 API Key Architecture

Each Organization has:
- `sk_live_...` keys for production
- `sk_sandbox_...` keys for testing

Keys are hashed at rest. Raw key shown only once at creation. Keys are scoped to an environment, revocable, and support future permission scoping.

### 13.3 Enforcement Rules

1. **Queryset level:** Every queryset filters by `organization=request.organization`.
2. **Service layer:** Every service is instantiated with an `organization` and `actor`.
3. **Database constraints:** `organization` is a non-nullable FK on every core entity with a DB index.

```python
# Correct pattern — enforced everywhere
def get_queryset(self):
    return Subscription.objects.filter(
        organization=self.request.organization
    )
```

---

## 14. Service Architecture

Business logic lives exclusively in service classes. Never in viewsets, serializers, or models.

### 14.1 Key Services

| Service | Responsibility |
|---|---|
| `SubscriptionCreationService` | Create subscription, generate first invoice, trigger initial charge |
| `SubscriptionCancelService` | Cancel with immediate or end-of-period semantics |
| `PlanChangeService` | Handle plan upgrades/downgrades with proration calculation |
| `InvoiceGenerationService` | Generate invoices at billing cycle renewal |
| `PaymentService` | Execute charge attempts via Nomba integration |
| `DunningService` | Schedule and orchestrate retry attempts |
| `PaymentRetryService` | Execute individual dunning retries |
| `EntitlementService` | Grant and revoke entitlements based on subscription status |
| `WebhookDispatchService` | Deliver and retry webhook events |
| `PortalSessionService` | Issue and validate portal session tokens |
| `CouponService` | Validate and apply coupon codes |
| `ProrationService` | Calculate proration amounts for plan changes |

### 14.2 Service Pattern

```python
class SubscriptionCreationService:
    def __init__(self, *, organization, actor):
        self.organization = organization
        self.actor = actor

    @transaction.atomic
    def create(self, customer, plan, payment_method, coupon=None):
        subscription = self._create_subscription(customer, plan, payment_method)
        invoice = self._generate_invoice(subscription, coupon)
        self._attempt_payment(invoice)
        self._grant_entitlements(subscription)
        self._emit_webhook(subscription)
        self._write_audit(subscription)
        return subscription
```

All billing workflows use `@transaction.atomic`. Money logic never partially commits.

---

## 15. Technical Requirements

### 15.1 Backend Stack

| Component | Choice |
|---|---|
| Framework | Django + Django REST Framework |
| Database | PostgreSQL |
| Task Queue | Celery + Redis (for dunning schedules, webhook delivery) |
| Cache | Redis |
| Auth | API key (`IsAPIKeyAuthenticated`) + session (portal) |
| Deployment | Docker |

### 15.2 Frontend Stack

| Component | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Styling | Tailwind CSS |
| API Layer | Tanstack Query |
| Auth | NextAuth.js |

### 15.3 Django App Structure

The backend is split into three top-level app groups under `src/`:

```
src/
├── users/                        # Auth, user profiles, session management
├── organizations/                # Multi-tenancy: orgs, memberships, API keys, IP whitelist
│
├── payment_gateway/              # Umbrella for all payment-related Django apps
│   └── subscription_engine/      # Core billing domain (only app in v1; others added here as platform grows)
│
├── developer_api/                # All public-facing developer API endpoints (ViewSets, serializers)
└── developer_dashboard/          # All internal dashboard endpoints (ViewSets, serializers)
```

**Rationale for `payment_gateway/` umbrella:**  
As the platform scales, additional payment-domain apps (e.g. `payout_engine`, `ledger`, `fraud_detection`) will be added under `payment_gateway/` rather than polluting the top-level `src/` namespace. For v1, `subscription_engine` is the only resident.

**Responsibility split between `developer_api` and `developer_dashboard`:**

| Layer | App | Auth | Consumers |
|---|---|---|---|
| Public API | `developer_api` | `IsAPIKeyAuthenticated` | Downstream developer integrations |
| Internal dashboard | `developer_dashboard` | Session / JWT (org member) | Org admins, billing managers |

Business logic and models live exclusively in `payment_gateway/subscription_engine/`. Both `developer_api` and `developer_dashboard` are thin routing/serialization layers that import from there — they own no domain logic.

### 15.4 Authentication: `IsAPIKeyAuthenticated`

All public developer API endpoints are protected by a custom DRF permission class:

```python
# src/developer_api/permissions.py

class IsAPIKeyAuthenticated(BasePermission):
    """
    Authenticates requests via Bearer API key.
    Resolves the Organization and environment from the key.
    Enforces: key validity, active status, environment, org status, IP whitelist.
    Sets request.organization and request.api_key_environment on success.
    """

    def has_permission(self, request, view):
        raw_key = self._extract_key(request)
        if not raw_key:
            return False

        api_key = self._resolve_key(raw_key)
        if not api_key or not api_key.is_active:
            return False

        if not self._ip_allowed(request, api_key.organization):
            return False

        request.organization = api_key.organization
        request.api_key_environment = api_key.environment
        return True
```

`developer_dashboard` endpoints use standard DRF session/JWT auth with organization membership checked via `OrganizationMembership`.

### 15.5 `PLATFORM_SURFACE` URL Routing

The main `urls.py` uses a `PLATFORM_SURFACE` Django setting to control which endpoint groups are mounted. This allows the same codebase to be deployed as a pure API gateway, a pure dashboard backend, or both.

**Valid values:**

| Value | Mounted endpoints |
|---|---|
| `DEVELOPER_API` | Only `developer_api` URLs (+ health, schema) |
| `DEVELOPER_DASHBOARD` | Only `developer_dashboard` URLs (+ health, schema) |
| `ALL` | Both `developer_api` and `developer_dashboard` URLs |

**Implementation pattern in `urls.py`:**

```python
from django.conf import settings

SURFACE = getattr(settings, "PLATFORM_SURFACE", "ALL")

developer_api_urls = []
developer_dashboard_urls = []

if SURFACE in ("DEVELOPER_API", "ALL"):
    from src.developer_api.urls import developer_api_router
    developer_api_urls = [
        *super_lazy_path("api/v1/", [[developer_api_router, "developer_api"]])
    ]

if SURFACE in ("DEVELOPER_DASHBOARD", "ALL"):
    from src.developer_dashboard.urls import developer_dashboard_router
    developer_dashboard_urls = [
        *super_lazy_path("api/v1/dashboard/", [[developer_dashboard_router, "dashboard"]])
    ]

urlpatterns += developer_api_urls + developer_dashboard_urls
```

**URL namespacing:**

| Surface | Base path |
|---|---|
| Developer API | `/api/v1/` |
| Developer Dashboard | `/api/v1/dashboard/` |

Swagger/OpenAPI schema generation is also surface-aware: when `PLATFORM_SURFACE=DEVELOPER_API`, only developer API endpoints appear in `/api/docs/`. When set to `DEVELOPER_DASHBOARD`, only dashboard endpoints appear.

### 15.6 Production-Grade Requirements

- All billing workflows wrapped in `@transaction.atomic`.
- Idempotency keys on all mutating endpoints and Nomba calls.
- DB indexes on `organization`, `status`, `current_period_end`, `customer`, `external_reference_ids`.
- Immutable `AuditLog` on every state transition.
- Webhook delivery with exponential backoff (max 5 retries over 24 hours).
- Soft deletes on Customer and Plan; no hard deletes on financial records.
- Environment separation (live / sandbox) at key and data level.
- IP whitelisting enforced inside `IsAPIKeyAuthenticated`.

---

## 16. Billing Cycles

| Interval | Description |
|---|---|
| `weekly` | Renews every 7 days |
| `monthly` | Renews on the same day each month |
| `annual` | Renews on the same day each year |
| `custom` | Renews every N days (configured per plan) |

Renewal is handled by a scheduled Celery task that:
1. Identifies subscriptions where `current_period_end <= now`.
2. For each: generates an Invoice, attempts charge via `PaymentService`.
3. On success: advances `current_period_start` and `current_period_end`, transitions to `active`, emits `invoice.paid`.
4. On failure: transitions to `past_due`, creates initial `DunningAttempt`, emits `invoice.payment_failed`.

---

## 17. Security Requirements

- API keys hashed with bcrypt at rest; raw key shown exactly once.
- Webhook payloads signed with HMAC-SHA256 per organization secret.
- Portal sessions are short-lived JWT tokens (1 hour TTL).
- IP whitelist enforcement per organization.
- All financial amounts in smallest currency unit (kobo) — no floating point.
- PII handled per applicable data regulations; logs redacted of card numbers.
- SQL injection prevented via ORM; no raw queries in business logic.

---

## 18. Judging Criteria Mapping

| Criterion | How Nombapay Addresses It |
|---|---|
| **State-machine completeness** | 7 explicit states, validated transitions, service-layer enforcement, no boolean flags |
| **Dunning sophistication** | Configurable retry schedule, `DunningAttempt` records, customer notification events, `unpaid` state for exhausted dunning |
| **Multi-tenant cleanliness** | Organization FK on every entity, queryset-level scoping, environment separation, IP whitelisting |
| **API ergonomics** | Versioned REST API, consistent response envelope, idempotency keys, cursor-based pagination, signed webhooks |

---

## 19. Out of Scope (v1)

The following are explicitly deferred to future versions:

- Revenue analytics dashboard
- Tax calculation (VAT/GST)
- Multi-currency subscription plans
- Refund management (manual process in v1)
- Subscription pausing
- Usage-based billing
- Free plan (zero-amount plan is a workaround)
- Mobile SDK

---

## 20. Glossary

| Term | Definition |
|---|---|
| Organization | A developer company or team using Nombapay (multi-tenancy unit) |
| Customer | A billable end-user of a downstream product |
| Plan | A pricing configuration (amount, interval, features) |
| Subscription | The active contract between a Customer and a Plan |
| Invoice | A record of what is owed for a billing period |
| Payment | The outcome of a charge attempt |
| Dunning | The process of retrying failed payments on a schedule |
| Entitlement | A feature grant derived from an active subscription |
| Proration | The adjustment for mid-cycle plan changes |
| Webhook | An outbound HTTP event to a downstream system |
| Nomba | The underlying payment platform providing primitives |
| Kobo | Smallest unit of Nigerian Naira (1 NGN = 100 kobo) |
| `PLATFORM_SURFACE` | Django setting controlling which endpoint groups (`DEVELOPER_API`, `DEVELOPER_DASHBOARD`, `ALL`) are mounted at runtime |
| `IsAPIKeyAuthenticated` | DRF permission class that authenticates requests via Bearer API key and resolves `request.organization` |
| `payment_gateway/` | Top-level Django app umbrella for all payment-domain apps; `subscription_engine` is its only resident in v1 |
| `developer_api` | Django app containing all public-facing developer API ViewSets and serializers |
| `developer_dashboard` | Django app containing all internal dashboard ViewSets and serializers |