# `PLATFORM_SURFACE` — Selecting which API surface is mounted

The backend ships two public-facing API surfaces:

| Surface | Base path | Auth | Audience |
|---|---|---|---|
| `developer_api` | `/api/v1/` | API key (`IsAPIKeyAuthenticated`) | Downstream developers calling Sub from their own apps |
| `developer_dashboard` | `/api/v1/dashboard/` | Session / JWT (`IsAuthenticated` + `IsOrganizationMember`) | The internal Next.js dashboard frontend |

In production we deploy **two replicas** of the same codebase, each pinned to one
surface via the `PLATFORM_SURFACE` environment variable. Shared cross-surface
routers (auth, users, organizations, notifications, password reset, health,
schema) are always mounted regardless of surface.

## Valid values

| Value | What is mounted |
|---|---|
| `DEVELOPER_API` | Only the `developer_api` surface (+ shared routers, health, schema) |
| `DEVELOPER_DASHBOARD` | Only the `developer_dashboard` surface (+ shared routers, health, schema) |
| `ALL` | Both surfaces — the default for local development |

## Configuration

Add to your environment:

```sh
# Replica consumed by downstream developers' apps
PLATFORM_SURFACE=DEVELOPER_API

# Replica consumed by the internal dashboard frontend
PLATFORM_SURFACE=DEVELOPER_DASHBOARD

# Local development: expose both surfaces
PLATFORM_SURFACE=ALL
```

The setting is read in `src/config/settings/common.py` and enforced in
`src/urls.py`. An invalid value raises `ValueError` at startup so misconfigured
deployments fail fast.