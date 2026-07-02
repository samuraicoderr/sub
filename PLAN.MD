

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