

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

- [x] Lock in the Nombapay backend structure from the PRD (Completed on 2026-06-21)
  - Added repo-level guidance in `AGENT.md` so future agents follow the `users` app pattern: `ViewSetHelperMixin`, action-based serializers/permissions, and router-first endpoint wiring.