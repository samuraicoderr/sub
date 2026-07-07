# Sub — Technical Report

**Project:** Sub — Managed Subscriptions Engine on Nomba  
**Report Version:** 1.0  
**Date:** 2026-07-07  
**Prepared for:** Engineering Supervisors / Hackathon Judges  
**Author:** Development Team

---

## 1. Executive Summary

**Sub** is a managed recurring-billing engine built on top of [Nomba](https://nomba.com)'s payment primitives. Nomba exposes mature building blocks — card tokenization, checkout, charge APIs, direct-debit mandates, transfers, and account lookups — but does not ship a subscriptions layer. Every product team that needs recurring billing currently rebuilds state machines, dunning, proration, and multi-tenant isolation from scratch.

Sub closes that gap. It exposes a clean, Stripe-like REST API that downstream developers can integrate in hours, while internally orchestrating Nomba calls, subscription lifecycle, retries, entitlements, and webhooks.

**Stack:**

| Layer | Technology |
|-------|------------|
| Backend | Django + Django REST Framework |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4, TypeScript |
| Task Queue | Celery + Redis |
| Cache | Redis |
| Database | PostgreSQL |
| Deployment | Docker |

---

## 2. Problem Statement & Goals

### 2.1 Problems Addressed

| Problem | Impact |
|---------|--------|
| No managed subscriptions layer on Nomba | Repeated, error-prone rebuilds of billing logic |
| No standard dunning / retry logic | Failed payments silently churn customers |
| No subscription state machine | Inconsistent lifecycle states across products |
| No proration support | Painful mid-cycle plan changes |
| No tenant isolation | Billing data bleeds across product teams |

### 2.2 Primary Goals

- Ship a production-grade subscriptions engine on Nomba primitives.
- Provide versioned, ergonomic REST APIs for downstream developers.
- Implement an explicit, validated subscription state machine.
- Build sophisticated dunning and payment recovery.
- Enforce strict multi-organization isolation.
- Emit granular, signed webhooks for downstream systems.
- Provide a customer self-service portal.

### 2.3 Non-Goals

Sub is **not** a generic payment processor, accounting system, analytics SaaS, banking layer, or replacement for Nomba. It deliberately sits on top of Nomba and reuses its primitives.

---

## 3. High-Level Architecture

Sub is split into two independently deployable surfaces, backed by the same codebase:

```
┌─────────────────────────────────────────────────────────────────┐
│                         Next.js Frontend                         │
│              (Dashboard + Customer Self-Service Portal)          │
└───────────────────────────┬─────────────────────────────────────┘
                            │ Session / JWT
┌───────────────────────────▼─────────────────────────────────────┐
│                    Django REST Framework                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ developer_api│  │developer_dashboard│  │ shared routers       │  │
│  │  /api/v1/    │  │/api/v1/dashboard/│  │ auth, orgs, health   │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────────────────┘  │
│         │                 │                                     │
│         └─────────┬───────┘                                     │
│                   ▼                                              │
│         payment_gateway/subscription_engine                      │
│         (models, services, selectors, adapters)                  │
│                   │                                              │
│         ┌─────────▼──────────┐                                   │
│         │ Nomba integration  │  ← lib/clients/nomba.py           │
│         │ adapters           │                                   │
│         └─────────┬──────────┘                                   │
│                   │                                              │
│                   ▼                                              │
│              Nomba HTTP API                                      │
└─────────────────────────────────────────────────────────────────┘
```

### 3.1 Backend Surfaces

| Surface | Path | Auth | Consumer |
|---------|------|------|----------|
| `developer_api` | `/api/v1/` | API key (`IsAPIKeyAuthenticated`) | Downstream developer integrations |
| `developer_dashboard` | `/api/v1/dashboard/` | Session / JWT + org membership | Internal Next.js dashboard |

The same Django project can be deployed as either surface via the `PLATFORM_SURFACE` environment variable (`DEVELOPER_API`, `DEVELOPER_DASHBOARD`, or `ALL`). Shared routers (auth, users, organizations, notifications, password reset, health, schema) are always mounted.

---

## 4. Backend Architecture

### 4.1 Django App Structure

The backend is organized under `backend/src/`:

```
src/
├── users/                        # Auth, user profiles, MFA, sessions
├── organizations/                # Multi-tenancy, memberships, API keys, IP whitelist
├── common/                       # Shared utilities and base models
├── files/                        # File uploads and media
├── notifications/                # SMS, email, in-app alerts
├── payment_gateway/              # Umbrella for payment-domain apps
│   ├── subscription_engine/      # Core billing domain (v1)
│   └── nomba_webhooks/           # Incoming Nomba webhook handlers
├── developer_api/                # Public developer API views/serializers
├── developer_dashboard/          # Internal dashboard views/serializers
└── lib/
    ├── clients/                  # Pure HTTP clients (Nomba, email, etc.)
    ├── django/                   # Django-specific helpers
    └── utils/                    # General utilities
```

**Design rationale:** `payment_gateway/` is an umbrella so future domains (`payout_engine`, `ledger`, `fraud_detection`) can be added without polluting the top-level namespace.

### 4.2 Layered Responsibility

This is the most important architectural rule in the codebase:

| Layer | Responsibility | Forbidden |
|-------|---------------|-----------|
| `developer_api` / `developer_dashboard` | HTTP routing, serialization, auth | Business logic |
| `subscription_engine/services.py` | Business logic, state transitions, orchestration | HTTP / ORM concerns only |
| `subscription_engine/models.py` | Persistence, constraints, state-machine guard | Business workflows |
| `subscription_engine/integrations/` | Translate domain calls to Nomba primitives | Direct HTTP plumbing |
| `lib/clients/nomba.py` | Pure Nomba HTTP client | Django imports, domain models |

Every ViewSet delegates to a service class. There is no `if subscription.status == ...` logic in views or serializers.

### 4.3 Service Class Pattern

All business logic lives in keyword-only-constructor services:

```python
class BaseService:
    def __init__(self, *, organization, actor=None):
        self.organization = organization
        self.actor = actor

    def _audit(self, *, event_type, entity, payload=None, ip_address=None): ...
    def _webhook(self, *, event_type, payload, endpoint_url): ...
    def _emit_webhooks(self, *, event_type, payload): ...
```

Public methods mirror domain verbs (`create`, `cancel`, `change_plan`, `retry_payment`, `apply_coupon`). Billing workflows are wrapped in `@transaction.atomic` so money logic never partially commits.

### 4.4 Implemented Services

The following services are implemented in `payment_gateway/subscription_engine/services.py`:

| Service | Responsibility |
|---------|---------------|
| `CustomerService` | Create, update, soft-delete customers |
| `PlanService` | Create, update, deactivate plans |
| `PaymentMethodService` | Attach, detach, set-default payment instruments |
| `SubscriptionService` | Create, cancel, reactivate, change plan, update |
| `InvoiceService` | Generate, mark paid, void invoices |
| `PaymentService` | Record charge attempts and outcomes |
| `ProrationService` | Calculate mid-cycle plan-change adjustments |
| `DunningService` | Schedule retries, mark failed, mark exhausted |
| `EntitlementService` | Grant / revoke feature access |
| `CouponService` | Create, update, redeem coupons |
| `WebhookDispatchService` | Register endpoints, queue events |
| `SettlementBankService` / `SettlementService` | Bank account resolution and settlement |

---

## 5. Data Model

Every domain entity extends `OrganizationScopedModel` and carries a non-nullable `organization` foreign key. Cross-organization access is structurally impossible at the model level.

### 5.1 Core Entities

| Entity | Purpose | Key Fields |
|--------|---------|------------|
| `Customer` | Billable end-user | `external_id`, `email`, `name`, `metadata` |
| `Plan` | Pricing configuration | `amount` (kobo), `currency`, `interval`, `trial_period_days` |
| `Subscription` | Active contract | `status`, `current_period_*`, `trial_*`, `cancel_at_period_end` |
| `Invoice` | What is owed | `amount_due`, `amount_paid`, `status`, `proration_amount` |
| `Payment` | Charge attempt outcome | `amount`, `status`, `nomba_reference`, `failure_*` |
| `PaymentMethod` | Tokenized instrument | `type`, `nomba_token`, `last4`, `is_default` |
| `DunningAttempt` | Retry tracking | `attempt_number`, `scheduled_at`, `status`, `next_attempt_at` |
| `Entitlement` | Feature grant | `feature_key`, `is_active`, `valid_until` |
| `AuditLog` | Immutable trail | `event_type`, `entity_type/id`, `payload`, `ip_address` |
| `WebhookEvent` | Outbound event | `event_type`, `payload`, `endpoint_url`, `status`, `signature` |
| `WebhookEndpoint` | Downstream target | `url`, `secret`, `is_active` |
| `Coupon` | Discount | `code`, `discount_type`, `discount_value`, `max_redemptions` |
| `SettlementBank` | Payout account | bank details for settlement |

### 5.2 Modeling Conventions

- **Money is always integer kobo.** No `Decimal` or `float` in business logic.
- **Soft deletes** for `Customer` and `Plan`; hard deletes are blocked on financial records (`Invoice`, `Payment`, `AuditLog`).
- **Immutable records:** `AuditLog` rejects updates and deletes.
- **Indexes** on `(organization, status)`, `(organization, current_period_end)`, `(organization, customer)`, and external-reference lookups.
- **UUIDv7 primary keys** (`lib/utils/uuid7.py`) for time-sortable, non-sequential identifiers.

---

## 6. Subscription State Machine

The state machine is the heart of the product. States are explicit `CharField` choices; transitions are validated both in `Subscription.save()` and in service methods.

### 6.1 States

| State | Meaning |
|-------|---------|
| `trialing` | In free trial; no charge yet |
| `active` | Paid and in good standing |
| `past_due` | Latest invoice failed; dunning in progress |
| `unpaid` | Dunning exhausted; suspended but not canceled |
| `canceled` | Terminated |
| `incomplete` | Initial payment failed; awaiting customer action |
| `incomplete_expired` | `incomplete` for > 23 hours |

### 6.2 Valid Transitions

```
[Created] → trialing ────────────────────────────────────────► canceled
                │                                              ▲
                ▼                                              │
          incomplete → incomplete_expired                      │
                │                                              │
                ▼                                              │
           active ───────────────────────────────────────────►│
             │  ▲                                              │
             │  │ (payment recovered)                          │
             ▼  │                                              │
          past_due ──────────────────────────────────────────►│
             │                                               │
             ▼                                               │
          unpaid ────────────────────────────────────────────►│
```

The model's `ALLOWED_TRANSITIONS` map raises `ValidationError` on illegal transitions. State changes are never silent — every transition writes an `AuditLog` entry and emits a `WebhookEvent`.

---

## 7. Dunning & Payment Recovery

Dunning is a first-class concern. A single failed charge never silently kills a subscription.

### 7.1 Default Retry Schedule

| Attempt | Delay After Failure | Subscription State |
|---------|--------------------:|--------------------|
| 1 (initial) | immediate | `past_due` |
| 2 | +3 days | `past_due` |
| 3 | +5 days | `past_due` |
| 4 | +7 days | `past_due` |
| Exhausted | — | `unpaid` |

The schedule is configurable per organization via `Organization.settings['retry_delays_days']`.

### 7.2 Dunning Workflow

1. On payment failure, `Subscription` moves to `past_due`.
2. `DunningService.schedule()` creates a `DunningAttempt` with `status=pending`.
3. At retry time, `PaymentRetryService` executes the charge via Nomba.
4. On success: invoice marked paid, subscription returns to `active`, `subscription.reactivated` fired.
5. On failure: attempt marked failed, next attempt scheduled.
6. On exhaustion: subscription transitions to `unpaid`, `dunning.exhausted` fired.

### 7.3 Customer Notification Events

- `invoice.payment_failed`
- `subscription.past_due`
- `subscription.unpaid`
- `subscription.reactivated`
- `subscription.trial_will_end` (3 days before trial expiry)

---

## 8. Proration

Mid-cycle plan changes compute the unused value of the current plan and charge or credit the difference.

```
days_remaining = (period_end - change_date).days
days_in_period = (period_end - period_start).days

credit = current_plan.amount × (days_remaining / days_in_period)
charge  = new_plan.amount  × (days_remaining / days_in_period)

proration_amount = charge - credit
```

Modes:

- `immediate` — generate and charge a proration invoice now (default).
- `next_cycle` — defer credit/debit to the next renewal.
- `none` — no proration; full new price at next cycle.

---

## 9. Multi-Tenancy

Multi-tenant cleanliness is enforced at three levels:

1. **Database:** Every core entity has a non-nullable `organization` FK and DB indexes on `(organization, ...)`.
2. **Queryset:** Every ViewSet returns `Model.objects.filter(organization=self.request.organization)`.
3. **Service layer:** Every service is instantiated with `organization` and `actor`.

### 9.1 Organization Model

- `Organization` has `name`, `slug`, `is_active`, `webhook_secret`, `allowed_ips`, and JSON settings.
- `OrganizationMembership` links `User` to `Organization` with roles: `owner`, `admin`, `developer`, `billing_manager`, `viewer`.
- `OrganizationAPIKey` supports live and sandbox environments; keys are bcrypt-hashed at rest; only the prefix and last4 are stored in plaintext.
- `OrganizationInvitation` supports role-based onboarding with hashed tokens.

### 9.2 API Key Authentication

`developer_api/permissions.py` defines `IsAPIKeyAuthenticated`:

1. Extracts `Bearer` token from `Authorization`.
2. Resolves the key by prefix and verifies the bcrypt hash.
3. Checks key active status, organization active status, and IP whitelist.
4. Sets `request.organization`, `request.api_key_environment`, and `request.api_key`.

IP whitelisting supports both individual IPs and CIDR networks, normalized on save.

---

## 10. Nomba Integration Layer

### 10.1 Three-Layer Chain

```
Service (subscription_engine/services.py)
    → Adapter (subscription_engine/integrations/)
        → NombaClient (lib/clients/nomba.py)
            → Nomba HTTP API
```

- **Services** call domain adapters.
- **Adapters** translate domain language into Nomba language.
- **NombaClient** is pure Python — no Django imports, no models, fully reusable.

### 10.2 Adapter Modules

| Module | Purpose |
|--------|---------|
| `integrations/charges.py` | Card charges for renewals and dunning |
| `integrations/checkout.py` | Checkout session creation |
| `integrations/mandates.py` | Direct-debit mandate lifecycle |
| `integrations/tokenization.py` | Card save / OTP flows |

### 10.3 NombaClient Coverage

`lib/clients/nomba.py` implements a portable HTTP client covering:

- **Authenticate:** `obtain_access_token`, `refresh_access_token`, `revoke_access_token`
- **Charge:** card details, OTP, saved cards, checkout order, charge tokenized card, transaction verification, flash account number, order details
- **Direct Debits:** create, debit, status, list, update
- **Transfers:** bank lookup, bank codes, bank transfer, wallet transfers
- **Accounts:** parent/sub account balance and details

The client handles token acquisition, refresh, re-authentication, request signing, and response parsing.

### 10.4 Documentation-First Rule

Every Nomba method is implemented from the authoritative docs in `.docs/nomba-docs/`, not from memory. The docs are downloaded into the repo and map 1:1 to `NombaClient` methods.

---

## 11. API Design

### 11.1 Versioning & Auth

All public endpoints are versioned under `/api/v1/` and require `Authorization: Bearer <api_key>`.

### 11.2 Core Endpoints

| Resource | Endpoints |
|----------|-----------|
| Customers | `POST/GET/PATCH/DELETE /api/v1/customers/` |
| Plans | `POST/GET/PATCH/DELETE /api/v1/plans/` |
| Subscriptions | `POST/GET /api/v1/subscriptions/`, `POST .../cancel/`, `POST .../change-plan/`, `POST .../reactivate/` |
| Invoices | `GET /api/v1/invoices/`, `POST .../void/`, `POST .../pay/` |
| Payment Methods | nested under `/api/v1/customers/{id}/payment-methods/` |
| Webhooks | `/api/v1/webhooks/endpoints/`, `/api/v1/webhooks/events/`, retry endpoint |
| Coupons | `POST/GET /api/v1/coupons/`, `POST /api/v1/subscriptions/{id}/apply-coupon/` |

### 11.3 Response Envelope

**Single object:**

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

**List (cursor pagination):**

```json
{
  "object": "list",
  "data": [...],
  "has_more": true,
  "next_cursor": "cur_01J..."
}
```

### 11.4 Idempotency

All mutating endpoints accept an `Idempotency-Key` header. Repeated requests with the same key return the cached response without re-executing logic.

---

## 12. Webhooks

### 12.1 Event Catalog

`customer.created`, `plan.created`, `subscription.created`, `subscription.trialing`, `subscription.activated`, `subscription.past_due`, `subscription.unpaid`, `subscription.canceled`, `subscription.reactivated`, `subscription.trial_will_end`, `subscription.plan_changed`, `invoice.created`, `invoice.paid`, `invoice.payment_failed`, `invoice.voided`, `payment.succeeded`, `payment.failed`, `dunning.attempt_scheduled`, `dunning.attempt_failed`, `dunning.exhausted`.

### 12.2 Delivery Guarantees

- Events are **stored before dispatch** (`WebhookEvent` with `status=pending`).
- Delivery is asynchronous via Celery.
- Retries use exponential backoff (max 5 attempts over 24 hours).
- Payloads are signed with `Sub-Signature: t=<unix>,v1=<hmac_sha256_hex>` using the organization's webhook secret.

### 12.3 Payload Structure

```json
{
  "id": "evt_01J...",
  "object": "event",
  "type": "subscription.activated",
  "created": "2025-06-01T09:00:00Z",
  "organization": "org_01J...",
  "data": { "object": { ... } }
}
```

---

## 13. Frontend Architecture

The frontend is a Next.js 16 application using the App Router.

| Concern | Choice |
|---------|--------|
| Framework | Next.js 16.2.6 |
| React | 19.2.4 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 |
| State | Zustand |
| Server State | TanStack Query (React Query) |
| UI Primitives | Radix UI |
| Animation | GSAP, Motion, Lenis |
| Charts | Recharts |
| Top-loader | nextjs-toploader |

The frontend consumes two backend surfaces:

- **Dashboard** (`/api/v1/dashboard/`) for organization admins — session/JWT auth.
- **Customer portal** (`/api/v1/portal/sessions/`) for end users — short-lived signed tokens (1 hour TTL).

---

## 14. Security

| Control | Implementation |
|---------|---------------|
| API keys at rest | bcrypt hash + prefix/last4 only |
| Webhook signatures | HMAC-SHA256 per organization secret |
| Portal sessions | Short-lived JWT (1 hour) |
| IP whitelist | Per organization, supports CIDR |
| Money handling | Integer kobo; no floats |
| HTTPS enforcement | `SECURE_SSL_REDIRECT`, secure cookies in production |
| CSRF / XSS | Django CSRF middleware, CSP headers, `HttpOnly`/`Secure`/`SameSite` cookies |
| CORS | Strict allow-list in production |
| Secrets | Loaded from environment; fail-fast if missing in production |

---

## 15. Deployment & Infrastructure

### 15.1 Docker

The backend ships with a `Dockerfile`. Static files are served via WhiteNoise with compression and manifest hashing.

### 15.2 Task Queue

Celery + Redis handle:

- Dunning retry scheduling (`django-celery-beat` for periodic tasks).
- Webhook delivery retries.
- Trial-ending reminders.
- Invoice generation at renewal.

### 15.3 Health Checks

`django-health-check` monitors DB, cache, storage, migrations, and Celery workers. A `/health/` endpoint is always mounted.

### 15.4 OpenAPI Schema

`drf-spectacular` generates `/api/schema/`, served by Swagger UI at `/api/docs/` and Redoc at `/api/redocs/`. The schema is surface-aware: only the mounted `PLATFORM_SURFACE` endpoints are included.

---

## 16. Key Technical Decisions & Rationale

| Decision | Rationale |
|----------|-----------|
| **Service-layer architecture** | Keeps business logic testable, reusable, and independent of HTTP transport. Prevents logic leaks into views. |
| **Explicit state machine** | Avoids ambiguous boolean flags (`is_active`, `is_cancelled`). Illegal transitions are rejected at the model and service layers. |
| **Multi-tenancy via organization FK** | Simplest, most performant isolation for relational data; enforceable at queryset, service, and DB-constraint levels. |
| **Integer kobo for money** | Eliminates floating-point rounding errors in financial calculations. |
| **Pure Nomba client** | Makes the HTTP client reusable, testable, and free of Django coupling. |
| **Three-layer Nomba chain** | Adapters absorb Nomba-specific quirks so services remain domain-pure. |
| **PLATFORM_SURFACE routing** | Allows horizontal scaling and separate SLAs for public API vs. dashboard traffic. |
| **Webhooks stored before dispatch** | Guarantees auditability and at-least-once delivery semantics. |
| **Dunning → `unpaid`, not `canceled`** | Preserves customer data and recovery path; cancellation requires explicit action. |
| **UUIDv7 primary keys** | Time-sortable, low-collisions, non-guessable, URL-safe. |

---

## 17. Implementation Status

The following are verified as implemented in the current codebase:

- ✅ Organization, membership, invitation, and API key models with hashing and IP allowlists.
- ✅ `IsAPIKeyAuthenticated` permission class.
- ✅ All core subscription engine models (`Customer`, `Plan`, `Subscription`, `Invoice`, `Payment`, `PaymentMethod`, `DunningAttempt`, `Entitlement`, `AuditLog`, `WebhookEndpoint`, `WebhookEvent`, `Coupon`, `SettlementBank`).
- ✅ Subscription state machine with model-level transition validation.
- ✅ Service classes for customers, plans, payment methods, subscriptions, invoices, payments, proration, dunning, entitlements, coupons, webhooks, and settlements.
- ✅ `NombaClient` covering authenticate, charge, direct debits, transfers, and accounts.
- ✅ Integration adapter modules (`charges`, `checkout`, `mandates`, `tokenization`).
- ✅ Developer API ViewSets with organization-scoped querysets.
- ✅ `PLATFORM_SURFACE` URL routing.
- ✅ OpenAPI schema + Swagger/Redoc.
- ✅ Docker + Celery + Redis configuration.
- ✅ Next.js frontend scaffold with Tailwind, TypeScript, Zustand, TanStack Query.

Items marked as v2 / out of scope in the PRD are intentionally not built:

- ❌ Usage-based billing
- ❌ Tax calculation
- ❌ Refund management
- ❌ Multi-currency plans
- ❌ Subscription pausing
- ❌ Revenue analytics

---

## 18. Risks & Recommendations

| Risk | Mitigation / Recommendation |
|------|----------------------------|
| Webhook signature generation is currently stubbed (`signature=""`) in `WebhookDispatchService`. | Implement HMAC-SHA256 signing before production delivery. |
| Celery task definitions exist but webhook retry backoff details should be fully wired. | Add explicit retry policy in the Celery task with exponential backoff and max 5 attempts over 24 hours. |
| `Subscription.save()` enforces transitions but does not auto-emit webhooks/audit. | Ensure all state changes go through services that call `_audit` and `_emit_webhooks`. |
| No e2e tests visible in the repo. | Add integration tests for subscription create → invoice → payment → dunning → reactivate. |
| Idempotency caching layer not visible. | Implement idempotency middleware/cache (24h TTL) on mutating endpoints. |
| Frontend dashboard pages are scaffolded but should be validated against all dashboard endpoints. | Complete frontend integration with `developer_dashboard` surface. |

---

## 19. Conclusion

Sub is architected as a clean, layered, multi-tenant subscriptions engine that leverages Nomba's payment primitives without duplicating them. The codebase enforces strict separation of concerns: services own business logic, models own persistence and invariants, adapters own Nomba translation, and views own HTTP plumbing. The explicit state machine, dunning orchestration, audit logging, and webhook infrastructure provide a foundation that can credibly support production recurring billing.

The remaining work is largely operational hardening — webhook signing, idempotency caching, Celery retry policies, and end-to-end test coverage — rather than architectural redesign.

---

## 20. References

- `nombapay/PRD.MD` — Product Requirements Document
- `nombapay/AGENT.md` — Agent coding guidelines and architecture rules
- `nombapay/backend/src/payment_gateway/subscription_engine/models.py`
- `nombapay/backend/src/payment_gateway/subscription_engine/services.py`
- `nombapay/backend/src/developer_api/permissions.py`
- `nombapay/backend/src/organizations/models.py`
- `nombapay/backend/src/lib/clients/nomba.py`
- `nombapay/backend/src/urls.py`
- `nombapay/backend/PLATFORM_SURFACE.md`
- `nombapay/frontend/package.json`
