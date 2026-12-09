# ADR-004: Product Direction — Focused Angular Authorization Library

**Status:** Accepted  
**Date:** December 9, 2026  
**Authors:** AccessLens Architecture & Product Audit

---

## 1. Context

AccessLens `0.2.0` is published on npm with verified Angular 20, 21, and 22 compatibility, zero third-party runtime dependencies (`tslib` only), Signals-native state, `*hasPermission`, `permissionGuard`, and `EvaluationResult`. To maximize genuine npm adoption, AccessLens must choose between:

- **Option 1 — Focused Angular Authorization Library:** Permission checks, role-to-permission mapping, route protection, explainable decisions, field-level display authorization, diagnostics, and testing.
- **Option 2 — Complete Angular Security Toolkit:** Permissions plus authentication, JWT parsing/storage, session management, feature flags, input masking, and HTTP interceptors.

---

## 2. Decision

Adopt **Option 1 — Focused Angular Authorization Library**.

---

## 3. Rationale

1. **Ecosystem Positioning:** `ngx-permissions` (`337k`/mo) lags in Signals-native ergonomics and explainability, while `@casl/angular` (`99.5k`/mo) lacks built-in route guards and carries `@casl/ability` + `@ucast/mongo2js` overhead. AccessLens wins by being the cleanest, zero-bloat, Signals-first Angular authorization + route-guard library.
2. **Adoption & Trust:** Teams already use Auth0, OIDC, or custom backend sessions for authentication. A library that forces auth/JWT opinions creates friction; a focused authorization toolkit integrates with *any* auth stack in minutes.
3. **Security & Maintenance:** Keeping JWT/session storage out of scope minimizes security liability and keeps the Partial-Ivy package small (`~32 kB` tarball) across Angular 20, 21, 22, and beyond.

---

## 4. Consequences

- All future features (`0.3.x`–`1.0.0`) must feed through the single central evaluator (`evaluatePermissionCheck`) and preserve zero external runtime dependencies.
- Authentication, JWT handling, generic feature flags, and `<input>` formatting are permanently out of scope.
