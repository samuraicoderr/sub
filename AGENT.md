# Medibook Coding Notes

This repo is split into a Next.js frontend and a Django backend.
Always follow existing patterns first, then extend them consistently.

This project values **beautiful, scalable, production-grade code**.
Prefer clear architecture over clever shortcuts.

---

# Engineering Philosophy

- Write code as if it will scale to thousands of users.
- Optimize for **clarity, separation of concerns, and long-term maintainability**.
- Prefer explicit structure over implicit magic.
- Keep view layers thin and business logic isolated.
- Favor consistency over novelty.

Beautiful code in this project means:
- Clear responsibilities
- Small, composable units
- Explicit naming
- No hidden side effects
- Predictable patterns across apps

---

# Backend Architecture Principles

## 1. Service-Oriented Pattern (IMPORTANT)

Business logic should live in **service classes**, not inside viewsets.

### Rules

- ViewSets orchestrate.
- Serializers validate and shape data.
- Services contain business logic.
- Models represent state only.

Avoid:
- Fat viewsets
- Logic-heavy serializers
- Random helper functions scattered across modules

Prefer:

```
apps/
  appointments/
    services/
      booking_service.py
      availability_service.py
```

### Service Class Pattern

Use classes instead of loose functions.

```python
class AppointmentBookingService:
    def __init__(self, *, user):
        self.user = user

    def book(self, doctor, slot):
        self._validate_slot(slot)
        return self._create_appointment(doctor, slot)

    def _validate_slot(self, slot):
        ...

    def _create_appointment(self, doctor, slot):
        ...
```

### When to use which method type?

- `@staticmethod` → pure utility logic that does not depend on class or instance state
- `@classmethod` → factory constructors or alternative constructors
- instance methods → when state (`self`) matters
- private methods (`_method`) → internal workflow steps

Prefer instance-based services when a workflow has context (e.g., user, request).

---

# Backend Conventions

## ViewSets

- Put API logic in DRF `GenericViewSet` classes using  `rest_framework.mixins.[ListModelMixin, RetrieveModelMixin, CreateModelMixin, UpdateModelMixin, DestroyModelMixin]` where appropriate.
- Subclass `ViewSetHelperMixin` from `backend/src/lib/django/views_mixin.py`.
- Each viewset must define:
  - `serializers`
  - `permissions`
  - `filters`

All action-config should be dictionary-driven and keyed by `self.action`.

Example:

```python
class AppointmentViewSet(ViewSetHelperMixin, viewsets.GenericViewSet):
    serializers = {
        "book": BookAppointmentSerializer,
        "default": AppointmentSerializer,
        "public": PublicAppointmentSerializer,
    }

    permissions = {
        "book": [IsAuthenticated],
        "default": [IsAuthenticated],
        "public": [AllowAny],
    }

    @action(detail=False, methods=["post"])
    def book(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        service = AppointmentBookingService(user=request.user)
        appointment = service.book(**serializer.validated_data)

        return Response(
            AppointmentSerializer(appointment).data,
            status=status.HTTP_201_CREATED,
        )
```

## Action Rules

- Use `@action(detail=False, ...)` for custom endpoints.
- Never create ad hoc function-based views.
- Keep endpoint names explicit and small.
- Let `ViewSetHelperMixin` resolve serializers, permissions, and filters.
- Use `admin_` prefix for admin-only endpoints.

---

# Production-Grade Best Practices

## Separation of Concerns

- Views → HTTP orchestration
- Serializers → validation & transformation
- Services → business logic
- Models → persistence & relations
- Selectors (optional) → complex read queries

If logic grows, extract:
- `services/`
- `selectors/`
- `tasks/` (for async jobs later)

---

## Transactions

For multi-step DB workflows:

```python
from django.db import transaction

@transaction.atomic
def book(...):
    ...
```

Never leave state partially written.

---

## Query Optimization

- Always use `select_related` and `prefetch_related` where appropriate.
- Avoid N+1 queries.
- Keep queryset logic inside:
  - `get_queryset()`
  - or selector classes

---

## Validation Rules

- Basic shape validation → serializer
- Cross-entity validation → service layer
- Never rely only on frontend validation.

---

## Error Handling

- Raise DRF `ValidationError` for user errors.
- Keep error messages short and explicit.
- Do not leak internal details.

---

## Scaling Mindset

Even though this is a final-year project:

- Avoid tight coupling between apps.
- Avoid circular imports.
- Design services so they can later move to:
  - background jobs
  - Celery tasks
  - microservices (if needed)

---

## Naming Conventions

- Use full words (no cryptic abbreviations).
- Service classes should end with `Service`.
- Selector classes should end with `Selector`.
- Keep file names aligned with class purpose.

Good:

- `appointment_booking_service.py`
- `doctor_availability_service.py`

Avoid:

- `helpers.py`
- `utils.py` (unless truly generic)

---

# Users App Pattern (Reference Implementation)

The `users` app is the architectural reference.

All viewsets:
- subclass `ViewSetHelperMixin + GenericViewSet`
- declare `serializers`, `permissions`, `filters`
- expose endpoints with `@action`
- keep business logic out of the view layer

Mirror this structure in new apps.

---

# Model Guidance

- Use clear nouns.
- Keep schema minimal for MVP.
- No speculative fields.
- Add constraints where logically required.
- Use indexes for frequently queried fields.
- Prefer explicit `related_name`.

---

# Routing Guidance

- Register viewsets in app-level `routers.py`.
- Export routers to `backend/src/urls.py`.
- Keep route names predictable.
- Avoid deeply nested routes unless necessary.
- and add them like thus in `backend/src/urls.py`:

```python
# ...
sub_routers = [
    [users_router, "user"],
    [auth_router, "auth"],
    [oauth_router, "oauth"],
    # [files_router, "files"],
    [notification_router, "notifications"],
    [chats_router, "chats"],
    # [common_router, "common"],
    [password_reset_router, "password_reset", "password_reset"],
    # App's Studio routes
    # ... other routers
]


urlpatterns = [
    # api
    *super_lazy_path("api/v1/", sub_routers, use_tag_as_default_namespace=False),
]
# ...
```

---

# Project Scope (Strict)

This is a final-year project. Stay within PRD:

- hospital discovery
- doctor onboarding/invites
- doctor availability
- appointment booking
- appointment reminders & calendar export (later)
- appointment-scoped chat

Do NOT expand into:
- medical records
- payments
- insurance
- video calls
- AI features

---

# Code Quality Standards

Before writing code, ask:

- Is this responsibility in the correct layer?
- Is the logic reusable?
- Would another developer understand this in 30 seconds?
- Is this scalable?
- Is this consistent with existing patterns?

If something feels messy, refactor early.

---

Full PRD is at @.docs/PRD.MD
