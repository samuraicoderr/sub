# Dashboard And Operations Audit

Date: 2026-05-15

## Existing state

- Auth, onboarding, users, organizations, invitations, settings, and notifications already exist.
- The dashboard shell has been replaced with an operations-focused interface covering projects, chapters, logs, payments, reports, team, settings, and payout queue screens.
- Frontend data uses typed adapters with fallback workspace data while real organization-scoped operations endpoints are connected.

## Backend contracts added

All operations endpoints are scoped under an organization:

- `GET/POST /api/v1/organizations/:organization_id/projects/`
- `GET/PATCH/DELETE /api/v1/organizations/:organization_id/projects/:id/`
- `GET/POST /api/v1/organizations/:organization_id/project-members/`
- `GET/POST /api/v1/organizations/:organization_id/chapters/`
- `GET/PATCH/DELETE /api/v1/organizations/:organization_id/chapters/:id/`
- `GET/POST /api/v1/organizations/:organization_id/artifacts/`
- `GET/PATCH/DELETE /api/v1/organizations/:organization_id/artifacts/:id/`
- `GET/POST /api/v1/organizations/:organization_id/artifacts/:artifact_id/revisions/`
- `POST /api/v1/organizations/:organization_id/artifacts/:artifact_id/revisions/:id/approve/`
- `GET /api/v1/organizations/:organization_id/payment-entries/`
- `POST /api/v1/organizations/:organization_id/payment-entries/authorize/`
- `GET/POST /api/v1/organizations/:organization_id/payout-batches/`
- `POST /api/v1/organizations/:organization_id/payout-batches/:id/mark-paid/`
- `GET/POST /api/v1/organizations/:organization_id/payout-schedules/`
- `GET /api/v1/organizations/:organization_id/operations-summary/`

## Core workflow now covered

- Artifacts are assigned work units with word constraints, payment rate, currency, reviewer, and deadline.
- Revisions are immutable snapshots after approval.
- Approving a revision calculates payment from approved word count and artifact rate.
- Payment entries feed a payout queue; accountants/admins can authorize entries and mark payout batches paid.

## Remaining server work

- Add dedicated accountant organization role type or formal permission seed data.
- Add daily log persistence if logs remain separate from artifact revision submissions.
- Add workspace/Excalidraw persistence and share request tables.
- Add production RLS if the backend moves to Supabase/Postgres policies rather than Django permissions only.

