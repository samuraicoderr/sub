

## Agent Handoff Instructions
Make sure as you execute you update this file marking completed items and adding notes on what you did, so the next agent can pick up where you left off without needing to read the whole codebase again. Please always keep this instruction section in the this PLAN.md file for the next agent to see and follow.
Here's a sample format for an entry:
- [x] <Task description> (Completed on YYYY-MM-DD)
  - <Short note on what you did, including files touched and any important details.>
  - ...
- [ ] <Next task description> (Not started)
  - <Short note on what you plan to do, including files you expect to touch and any important details.>
  - ...

## Backend Handoff Status

- [x] Lock in the Sub backend structure from the PRD (Completed on 2026-06-21)
  - Added repo-level guidance in `AGENT.md` so future agents follow the `users` app pattern: `ViewSetHelperMixin`, action-based serializers/permissions, and router-first endpoint wiring.
- [x] Implement Celery task system for subscription lifecycle (Completed on 2026-07-02)
  - Created `backend/src/payment_gateway/subscription_engine/tasks.py` with four beat-driven tasks:
    - `renew_subscriptions` — generates renewal invoices, attempts charges, transitions to `past_due` + starts dunning on failure.
    - `execute_dunning` — runs pending `DunningAttempt` retries, recovers to `active` or schedules next retry / exhausts to `unpaid`.
    - `dispatch_webhooks` — delivers queued `WebhookEvent`s with HMAC-SHA256 signatures and exponential backoff (max 5 retries).
    - `expire_incomplete_subscriptions` — transitions `incomplete` subscriptions to `incomplete_expired` after 23 hours.
  - Updated `backend/src/config/settings/redis_settings.py` with `CELERY_BEAT_SCHEDULE`, default queue `subscriptions`, and UTC config.
  - Added `worker`, `beat`, and `flower` targets to `backend/Makefile`.
  - Note: automated card/bank-debit recurring charges are not yet supported by the current Nomba client surface; mandate debits are fully wired. Card auto-charge will need a tokenized-charge endpoint added to `NombaClient` / integration adapters when available.
- [x] Implement ProrationService and subscription state machine enforcement (Completed on 2026-07-02)
  - Added `ProrationService` in `backend/src/payment_gateway/subscription_engine/services.py` with `calculate()` returning `proration_amount`, `days_remaining`, `days_in_period`, `credit`, and `charge` per PRD section 8.1.
  - Added `ProrationService.Mode.IMMEDIATE / NEXT_CYCLE / NONE` and wired `SubscriptionService.change_plan()` to handle all three modes:
    - `immediate` positive proration → create invoice + attempt mandate charge; negative proration → store credit in subscription metadata.
    - `next_cycle` → store pending proration in metadata for the next renewal.
    - `none` → change plan with no proration invoice.
  - Updated `developer_api` change-plan action to accept `proration_mode` (default `immediate`) and optional `proration_amount`.
  - Added explicit state machine transition validation on `Subscription.save()` via `ALLOWED_TRANSITIONS` per PRD section 6.3; illegal transitions raise `ValidationError`.
  - Fixed `SubscriptionService.create()` to leave initial payment failures in `incomplete` (matching PRD) instead of transitioning to `past_due`.
  - Updated `renew_subscriptions` Celery task to also process `trialing` subscriptions at period end, transitioning to `active` on success or `past_due` + dunning on failure.
  - Added tests for proration calculation, all three change-plan modes, and state machine allowed/disallowed transitions (16/16 subscription engine tests passing).