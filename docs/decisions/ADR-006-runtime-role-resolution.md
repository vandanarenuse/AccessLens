# ADR-006: Runtime Role-to-Permission Resolution (`v0.4.0` Candidate)

**Status:** Accepted  
**Date:** December 9, 2026  
**Authors:** AccessLens Architecture Review (Phase 24)

---

## 1. Context

In `v0.3.0`, AccessLens introduced `validateRolePermissionMap()` for static validation of role-to-permission maps, but `PermissionStore` and `AccessLensService` only stored flat permission tokens. Applications receiving role claims (such as `['Manager', 'Analyst']`) from authentication backends had to manually expand roles into permissions and manage overlapping-permission revocation in application code.

---

## 2. Decision

Extend `AccessLensConfig`, `PermissionStore`, `AccessLensService`, and `AccessLensTestHarness` with native **runtime role-to-permission resolution**:

1. **Configuration (`AccessLensConfig.roleMap`):** `provideAccessLens({ roleMap })` accepts a `RolePermissionMap`, validated at store initialization via `validateRolePermissionMap()`. Invalid role maps fail closed to an empty `Map`.
2. **Prototype-Safe Lookup:** `PermissionStore` resolves roles through an internal `ReadonlyMap<string, readonly PermissionToken[]>` rather than plain object indexing, eliminating prototype lookup (`__proto__`, `constructor`, `prototype`, `toString`).
3. **Two-Source Signal Union:** `PermissionStore` maintains separate `_directPermissions` and `_roles` Signals and computes `permissions` as their immutable union (`ImmutablePermissionSet`).
4. **Centralized Evaluation:** `*hasPermission`, `permissionGuard`, `has()`, `check()`, `checkResult()`, and `checkImmediate()` continue evaluating exclusively through `evaluatePermissionCheck(store.permissions(), config)`.

---

## 3. Semantics & Security Invariants

- **Unknown roles:** Valid role strings not present in `roleMap` fail closed (contribute zero permissions).
- **Malformed or reserved role names:** `null`, `undefined`, non-strings, empty/whitespace strings, and reserved keys (`__proto__`, `constructor`, `prototype`) throw `TypeError` on `setRoles`, `grantRole`, and `revokeRole`.
- **Overlapping permissions:** Revoking Role A recomputes the union of remaining active roles (plus direct permissions), preserving shared permissions still granted by Role B.
- **Logout / Reset (`clear()`):** Clears both `_directPermissions` and `_roles` so zero stale permissions survive logout.
- **Diagnostics Privacy:** `AccessDeniedDiagnosticEvent` never emits role names or permission tokens.
