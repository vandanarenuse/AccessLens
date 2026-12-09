# AccessLens: Feature Opportunity & Priority Analysis

**Date of Review:** December 9, 2026  
**Baseline Version:** `accesslens@0.2.0`  
**Status:** Verified Analysis

---

## 1. Current Baseline Inventory (`accesslens@0.2.0`)

| Capability | Current State in `0.2.0` | Notes |
| :--- | :--- | :--- |
| Centralized Evaluator (`evaluatePermissionCheck`) | **Verified** | Supports `'all'` (default) & `'any'`, fail-closed, `EvaluationResult` |
| UI Visibility (`*hasPermission` + `else`) | **Verified** | Signals `effect()`, `viewContainer.clear()` on denial |
| Route Protection (`permissionGuard`) | **Verified** | Functional `CanActivateFn`, `RedirectCommand`, loop guard |
| Signal State (`PermissionStore` + `AccessLensService`) | **Verified** | `WeakMap`-encapsulated `ImmutablePermissionSet`, `grant`/`revoke`/`set`/`clear` |
| Config Validator (`validatePermissionConfiguration`) | **Verified** | Single-config validation (tokens, duplicates, strategy) |
| Testing Utility (`provideAccessLensTesting`) | **Verified** | `TestBed` environment initializer |
| Single-Check Simulation (`AccessLensService.simulate`) | **Verified** | Pure hypothetical check without mutating store |

---

## 2. Candidate Feature Evaluation Matrix

| ID | Candidate Feature | Dev Usefulness | Market Demand | Differentiation | Complexity | Security Risk | Maintenance | Priority / Target |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **A** | **Explainable Permission Decisions** (enhance `EvaluationResult` with `matched`) | High | High | High (vs `ngx-permissions`) | Low | Low (safe codes only) | Low | **P1 — v0.3.x** |
| **B** | **Config Validation** (catalog & role-mapping validation) | High | Medium | High | Low–Med | Low (fail-closed) | Low | **P1 — v0.3.x** |
| **C** | **Testing Utilities** (harness for guard/directive/reason assertions) | High | High | High | Low | None | Low | **P1 — v0.3.x** |
| **H** | **Runtime Diagnostics** (dev-only logging & denial hook) | High | Medium | Medium | Low | Medium (must redact tokens/PII) | Low | **P1 — v0.3.x** |
| **D** | **Role-to-Permission Mapping** (roles expand to permissions) | Very High | Very High | Medium (parity with `ngx-permissions`) | Medium | Medium (revocation/union rules) | Medium | **P1 — v0.4.x** |
| **E** | **Minimal Resource / Attribute Authorization** (typed predicate/context) | Medium–High | Medium–High | Medium (simpler than CASL) | Medium | Medium (UX-only notice) | Medium | **P2 — v0.4.x** |
| **F** | **Field-Level Authorization & Display Masking** (`full`/`masked`/`hidden`) | High | Medium–High | High (no Signals-native Angular competitor) | Medium | High if misunderstood (requires backend redaction notice) | Medium | **P2 — v0.5.x** |
| **I** | **Multi-Role Policy Simulation** (isolated `SimulationSession`) | Medium | Medium | High | Medium | Low (isolated from store) | Low–Med | **P3 — v0.6.x** |
| **G** | **Permission Impact Analysis** (route/UI registry) | Low–Med | Low | High | Medium–High | Low | Medium | **P4 — Defer / v0.6.x+** |

---

## 3. Explicitly Rejected Capabilities

1. **Authentication / JWT / OAuth / Session Management:** Out of scope; overlaps `@auth0/auth0-angular` and `angular-oauth2-oidc`.
2. **Input Masking (`<input mask="...">`):** Out of scope; `ngx-mask` (`2.66M`/mo) already solves this cleanly.
3. **Generic Feature Flags:** Out of scope; `ngx-feature-toggle` addresses release toggles, not authorization.
4. **Full MongoDB-Style Query AST (`@ucast/mongo2js`):** Out of scope; CASL already owns heavy rule-AST authorization.
