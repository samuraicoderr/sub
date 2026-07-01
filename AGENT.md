# AGENT.md — Nombapay

> Instruction manual for AI coding assistants working on this codebase.
> Read this file completely before writing any code, editing any file, or answering any architecture question.

---

## What This Project Is

**Nombapay** is a managed recurring-billing engine built on top of Nomba's payment primitives. It gives downstream product teams a production-grade subscriptions layer so they do not have to build one themselves.

Stack: Django (backend) + Next.js (frontend).

This is a **hackathon project** judged on four criteria — every line of code must reflect them:

1. State-machine completeness
2. Dunning sophistication
3. Multi-tenant cleanliness
4. API ergonomics for downstream developers

---

## Repository Layout

```
nombapay/
├── .docs/
│   └── nomba-docs/          ← Authoritative Nomba API reference (read before any Nomba call)
│       ├── accounts/
│       ├── authenticate/
│       ├── charge/
│       ├── direct_debits/
│       ├── traansactions/
│       └── transfers/
│
├── backend/
│   └── src/
│       ├── users/                    ← Auth, profiles, sessions
│       ├── organizations/            ← Multi-tenancy, API keys, IP whitelist
│       │
│       ├── payment_gateway/          ← Umbrella for all payment-domain apps
│       │   └── subscription_engine/  ← Core billing domain (only app in v1)
│       │       ├── models/
│       │       ├── services/
│       │       ├── selectors/
│       │       └── integrations/     ← Nomba adapter modules (NOT the client)
│       │
│       ├── developer_api/            ← Public-facing API endpoints only
│       │   ├── views/
│       │   ├── serializers/
│       │   ├── urls.py
│       │   └── permissions.py        ← IsAPIKeyAuthenticated lives here
│       │
│       ├── developer_dashboard/      ← Internal dashboard endpoints only
│       │   ├── views/
│       │   ├── serializers/
│       │   └── urls.py
│       │
│       └── lib/
│           └── clients/
│               └── nomba.py          ← Pure Nomba HTTP client (no Django, reusable)
│
└── frontend/                         ← Next.js (App Router)
```

---

## Absolute Rules (Never Violate)

These apply to every file in this repo without exception.

### 1. Business logic lives in services only

```
✅ services/          → all business logic, state transitions, orchestration
❌ views / viewsets   → HTTP plumbing only
❌ serializers        → validation and representation only
❌ models             → persistence only
```

If you find yourself writing `if subscription.status == ...` inside a viewset or serializer, stop and move it to a service.

### 2. The subscription state machine is explicit

Never use boolean flags (`is_active`, `is_cancelled`) to represent subscription state. Always use `status = CharField(choices=SubscriptionStatus.choices)`.

Valid states: `trialing`, `active`, `past_due`, `unpaid`, `canceled`, `incomplete`, `incomplete_expired`.

Every transition must:
- Be validated in a service method
- Raise `ValidationError` for illegal transitions
- Write an `AuditLog` entry
- Emit a `WebhookEvent`

```python
# Correct pattern
def cancel(self, subscription):
    if subscription.status not in [SubscriptionStatus.ACTIVE, SubscriptionStatus.PAST_DUE]:
        raise ValidationError("Subscription cannot be canceled from current state.")
    subscription.status = SubscriptionStatus.CANCELED
    subscription.save(update_fields=["status"])
```

### 3. Every entity is organization-scoped

Every model that belongs to the subscription engine must have a non-nullable `organization` FK. Every queryset must filter by it. No exceptions.

```python
# Correct — always
def get_queryset(self):
    return Subscription.objects.filter(organization=self.request.organization)
```

Never return unscoped querysets. Never allow cross-organization access at any layer.

### 4. Money is always integers in kobo

Never use `float` or `Decimal` for monetary amounts in business logic. Store as `IntegerField` in kobo (1 NGN = 100 kobo). Convert to display format only at serializer output.

### 5. All billing workflows are atomic

Every service method that touches money must be wrapped in `@transaction.atomic`. A billing workflow that partially commits is a bug.

### 6. Nomba calls follow the three-layer chain

```
service → integrations adapter → NombaClient
```

- Services call adapters in `subscription_engine/integrations/`. Never `NombaClient` directly.
- `NombaClient` (`src/lib/clients/nomba.py`) is pure Python — zero Django imports, zero domain models.
- Before implementing any `NombaClient` method, read the corresponding `.docs/nomba-docs/<section>/<file>.md`. Never assume API shape from memory.

### 7. Webhooks are stored before dispatch

`WebhookEvent` records are written to the database before any delivery attempt. Delivery happens asynchronously via Celery. Never fire-and-forget.

### 8. Dunning never silently kills a subscription

A single failed charge moves the subscription to `past_due` and schedules a `DunningAttempt`. Only after all retries are exhausted does it transition to `unpaid`. `canceled` requires an explicit action.

---

## App Responsibilities

### `users/`
Authentication, authorization, user profiles, session handling. A user may belong to multiple organizations via `OrganizationMembership`.

### `organizations/`
Organization lifecycle, membership management, API key generation/revocation, IP whitelisting, environment separation (live / sandbox). The multi-tenancy layer.

### `payment_gateway/subscription_engine/`
All domain models, service classes, selector classes, and Nomba integration adapters. **This is the only place domain logic lives.**

Internal structure:
```
subscription_engine/
├── models/
│   ├── customer.py
│   ├── plan.py
│   ├── subscription.py
│   ├── invoice.py
│   ├── payment.py
│   ├── payment_method.py
│   ├── dunning_attempt.py
│   ├── entitlement.py
│   ├── audit_log.py
│   ├── webhook_event.py
│   └── coupon.py
├── services/
│   ├── subscription_creation_service.py
│   ├── subscription_cancel_service.py
│   ├── plan_change_service.py
│   ├── invoice_generation_service.py
│   ├── payment_service.py
│   ├── dunning_service.py
│   ├── payment_retry_service.py
│   ├── entitlement_service.py
│   ├── webhook_dispatch_service.py
│   ├── portal_session_service.py
│   ├── coupon_service.py
│   └── proration_service.py
├── selectors/           ← complex read queries, no writes
└── integrations/
    ├── charges.py       ← card charges for renewals and dunning
    ├── checkout.py      ← checkout session creation
    ├── mandates.py      ← direct debit mandate lifecycle
    └── tokenization.py  ← card save / OTP flows
```

### `developer_api/`
ViewSets and serializers for the public developer-facing REST API. Auth: `IsAPIKeyAuthenticated`. No business logic. Imports services from `subscription_engine`.

All routes mount under `/api/v1/`.

### `developer_dashboard/`
ViewSets and serializers for the internal dashboard API consumed by the Next.js frontend. Auth: session / JWT with `OrganizationMembership` check. No business logic. Imports services from `subscription_engine`.

All routes mount under `/api/v1/dashboard/`.

### `lib/clients/nomba.py`
Pure Nomba HTTP client. No Django. No models. Portable. Every method maps 1:1 to a doc file in `.docs/nomba-docs/`. Implement from the docs, not from memory.

---

## Service Class Pattern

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

Rules:
- Always `__init__(self, *, organization, actor)` — keyword-only.
- Public methods mirror domain verbs: `activate()`, `cancel()`, `retry_payment()`, `apply_coupon()`.
- Private methods (`_method`) are internal steps, never called from outside the service.
- `@staticmethod` for pure logic with no instance state.
- `@classmethod` for alternative constructors only.

---

## Authentication

### Public Developer API — `IsAPIKeyAuthenticated`
Defined in `src/developer_api/permissions.py`. Applied to every viewset in `developer_api/`.

What it does on a valid request:
- Extracts `Bearer` key from `Authorization` header
- Resolves to `OrganizationAPIKey` record (via hashed lookup)
- Validates: key active, organization active, IP whitelist
- Sets `request.organization` and `request.api_key_environment`

```python
class IsAPIKeyAuthenticated(BasePermission):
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

### Dashboard API — Session / JWT + Membership
Standard DRF session or JWT auth. Every view additionally checks that `request.user` has an `OrganizationMembership` for the requested organization with an appropriate role.

---

## `PLATFORM_SURFACE` Routing

The setting `PLATFORM_SURFACE` in Django settings controls which URL groups are mounted. The main `urls.py` reads it at startup:

| Value | What is mounted |
|---|---|
| `DEVELOPER_API` | `/api/v1/` (developer_api) only |
| `DEVELOPER_DASHBOARD` | `/api/v1/dashboard/` (developer_dashboard) only |
| `ALL` | Both (default for local dev) |

Health (`/health/`) and schema (`/api/docs/`) endpoints are always mounted regardless of surface. The OpenAPI schema reflects only the mounted surface — do not combine schemas across surfaces in one document.

When adding a new endpoint, place it in the correct app (`developer_api` or `developer_dashboard`). Never add subscription engine routes directly to the main `urls.py`.

---

## Nomba Integration

### The docs are the source of truth

```
.docs/nomba-docs/
├── authenticate/    → token lifecycle
├── charge/          → card capture, OTP, checkout, saved cards
├── direct_debits/   → mandate create/update/status
├── traansactions/   → transaction history
├── transfers/       → bank lookup, bank transfer, wallet transfer
└── accounts/        → account balances and details
```

Before writing or modifying any `NombaClient` method, open the relevant `.md` file. Every request shape, response shape, and auth requirement is defined there. Do not infer from training data.

### Call chain

```
SubscriptionService
    └── integrations/charges.py          (adapter — domain language)
            └── lib/clients/nomba.py     (pure HTTP — Nomba language)
```

### `NombaClient` method map

| Doc folder | Client methods |
|---|---|
| `authenticate/` | `obtain_access_token`, `refresh_access_token`, `revoke_access_token` |
| `charge/` | `submit_customer_card_details`, `submit_customer_card_otp`, `get_user_saved_cards`, `request_otp_before_saving_card`, `fetch_checkout_transaction_details`, `cancel_checkout_transaction`, `fetch_checkout_flash_account_number`, `get_order_details` |
| `direct_debits/` | `create_direct_debit`, `debit_mandate`, `check_direct_debit_status`, `list_direct_debit_mandates`, `update_direct_debit_status` |
| `transfers/` | `perform_bank_account_lookup`, `fetch_bank_codes`, `transfer_to_bank`, `transfer_between_accounts`, `perform_wallet_transfer_from_parent`, `perform_wallet_transfer_from_sub_account` |
| `accounts/` | `fetch_parent_account_balance`, `fetch_parent_account_details`, `fetch_sub_account_balance`, `fetch_sub_account_details` |

---

## API Response Standards

All `developer_api` responses use a consistent envelope. Never invent new shapes.

**Success (single object):**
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

**Error:**
```json
{
  "error": {
    "code": "subscription_not_cancelable",
    "message": "Subscription cannot be canceled from current state: canceled.",
    "param": null
  }
}
```

**List (paginated):**
```json
{
  "object": "list",
  "data": [...],
  "has_more": true,
  "next_cursor": "cur_01J..."
}
```

Rules:
- Cursor-based pagination, not page/offset.
- All amounts in kobo as integers.
- All timestamps as ISO 8601 UTC strings.
- `object` field on every response identifies the resource type.
- Avoid unnecessary nesting. Flat > nested.

---

## Idempotency

Every mutating endpoint accepts an `Idempotency-Key` header. The key is stored with the resulting resource. A repeated request with the same key returns the cached response without re-executing logic. Keys expire after 24 hours.

Endpoints that require idempotency: subscription creation, invoice payment, payment retry, webhook delivery, checkout initiation.

---

## Dunning Schedule

Default retry schedule after initial payment failure:

| Attempt | Delay | Subscription state |
|---|---|---|
| 1 (failure) | immediate | `past_due` |
| 2 | +3 days | `past_due` |
| 3 | +5 days | `past_due` |
| 4 | +7 days | `past_due` |
| exhausted | — | `unpaid` |

Each attempt creates a `DunningAttempt` record with `status=pending` before the charge is tried. The schedule is configurable per organization via organization settings.

---

## Webhook Events

Every state transition and meaningful billing event emits a `WebhookEvent`. Think Stripe-level granularity.

Full event list: `customer.created`, `plan.created`, `subscription.created`, `subscription.trialing`, `subscription.activated`, `subscription.past_due`, `subscription.unpaid`, `subscription.canceled`, `subscription.reactivated`, `subscription.trial_will_end`, `subscription.plan_changed`, `invoice.created`, `invoice.paid`, `invoice.payment_failed`, `invoice.voided`, `payment.succeeded`, `payment.failed`, `dunning.attempt_scheduled`, `dunning.attempt_failed`, `dunning.exhausted`.

Signature header: `Nombapay-Signature: t=<unix>,v1=<hmac_sha256_hex>`.

Payloads are signed with the organization's webhook secret. Store before dispatch. Retry with exponential backoff (max 5 attempts over 24 hours).

---

## Database & Indexing

Always index: `organization`, `status`, `current_period_end`, `customer`, external reference IDs.

```python
class Meta:
    indexes = [
        models.Index(fields=["organization", "status"]),
        models.Index(fields=["organization", "current_period_end"]),
    ]
```

Never hard-delete financial records (`Invoice`, `Payment`, `AuditLog`). Use soft deletes (`deleted_at`) for `Customer` and `Plan`.

`AuditLog` is immutable. No update or delete operations on it, ever.

---

## Pre-Commit Checklist

Before writing any code, ask:

- [ ] Is every queryset filtered by `organization`?
- [ ] Is business logic in a service, not a viewset or serializer?
- [ ] Is this billing workflow wrapped in `@transaction.atomic`?
- [ ] Are monetary values in kobo as integers?
- [ ] Is the state transition explicit and validated?
- [ ] Does this operation write an `AuditLog` entry?
- [ ] Does this operation emit a `WebhookEvent`?
- [ ] Does this endpoint support an `Idempotency-Key`?
- [ ] Is this Nomba call reading from `.docs/nomba-docs/` rather than assumed from memory?
- [ ] Is the new endpoint in the correct app (`developer_api` or `developer_dashboard`)?
- [ ] Would a payments engineer at Stripe respect this code?

If the answer to any of these is "no", fix it before committing.

---

## What We Are Not Building

Do not add scope that isn't listed below. If in doubt, don't build it.

```
✅ Managed subscriptions engine
✅ On top of Nomba primitives
✅ Multi-organization infrastructure
✅ Strong state machine
✅ Advanced dunning
✅ Developer-grade APIs
✅ Customer self-service portal
✅ Webhooks for downstream systems

❌ Generic payment processor
❌ Accounting or ledger software
❌ Analytics SaaS
❌ Banking infrastructure
❌ Usage-based billing (v2)
❌ Tax calculation (v2)
❌ Refund management (v2)
❌ Multi-currency plans (v2)
```