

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

- [x] Lock in the Medibook backend structure from the PRD (Completed on 2026-06-21)
  - Added repo-level guidance in `AGENT.md` so future agents follow the `users` app pattern: `ViewSetHelperMixin`, action-based serializers/permissions, and router-first endpoint wiring.
  - Captured the scope boundaries from the PRD so the backend stays focused on hospitals, bookings, invites, reminders, and appointment chat only.
- [x] Implement the hospital domain layer (Completed on 2026-06-21)
  - Added `Hospital`, `HospitalAdmin`, `Doctor`, and `DoctorInvitation` models with constraints and admin registration.
  - Added serializers, permissions, services, routers, and invitation email delivery for doctor onboarding.
- [x] Implement the booking domain layer (Completed on 2026-06-21)
  - Added `AvailabilitySlot` and `Appointment` models with constraints to protect slot integrity.
  - Added booking, cancel, reschedule, reminder payload, calendar export, serializers, viewsets, routers, and a Celery reminder task stub.
- [x] Implement the chat domain layer (Completed on 2026-06-21)
  - Added appointment-scoped `ChatThread` and `Message` models with serializers, permissions, services, admin registration, and routers.
- [x] Wire the backend into Django (Completed on 2026-06-21)
  - Registered `src.hospitals`, `src.bookings`, and `src.chats` in backend settings and exposed their routers in `backend/src/urls.py`.
  - Generated and committed initial migrations for the new apps.
- [x] Verify the backend build state (Completed on 2026-06-21)
  - `uv run python manage.py check` passes cleanly.
  - `manage.py test` could not complete in this environment because the shared Postgres test database already exists and Django cannot recreate it without manual cleanup.
