# AccessLens — Phase 6.1: Library Architecture & Public API Audit

**Date:** December 9, 2026  
**Scope:** `projects/accesslens` (`accesslens` root + `accesslens/masking` secondary entry point, `v0.5.0` prepared)  
**Audit Type:** Read-Only Architecture, Public API, Security, Developer Experience & Packaging Review

---

## 1. Executive Summary

**AccessLens** is well-structured for an independent, zero-third-party-dependency Angular permission library (`@angular/core`, `@angular/common`, `@angular/router`, `tslib`). Its core strengths are a single deterministic pure evaluator (`evaluatePermissionCheck`), fail-closed authorization and masking defaults, `WeakMap`-encapsulated immutable permission snapshots (`ImmutablePermissionSet`), prototype-safe role resolution (`validateRolePermissionMap`), metadata-only diagnostics, and a cleanly isolated `accesslens/masking` secondary entry point.

The audit identified **0 Critical, 0 High, 0 remaining Medium (`API-01` resolved), and 0 remaining Low (`API-02`, `ARCH-02`, `PKG-01`, `DX-01` resolved)** confirmed findings, plus **2 remaining Informational risks/opportunities (`RISK-01` documented)**.

---

## 2. Current Architecture

```
  [accesslens] (Root Entry Point)
   ├── types/permission-types.ts         (PermissionToken, PermissionStrategy, EvaluationResult, type guards)
   ├── evaluator/permission-evaluator.ts (evaluatePermissionCheck — pure central engine)
   ├── validator/permission-validator.ts (validatePermissionConfiguration, validateRolePermissionMap)
   ├── config/accesslens-config.ts       (provideAccessLens, ACCESS_LENS_CONFIG, internal AccessLensDiagnostics)
   ├── store/permission-store.ts         (ImmutablePermissionSet via WeakMap, PermissionStore Signals + roleMap)
   ├── services/accesslens.service.ts    (AccessLensService reactive Signal facade & mutations)
   ├── directives/has-permission.directive.ts (*hasPermission structural directive)
   ├── guards/permission.guard.ts        (permissionGuard functional CanActivateFn + RedirectCommand)
   └── testing.ts                        (provideAccessLensTesting, createAccessLensTestHarness)

  [accesslens/masking] (Secondary Entry Point)
   ├── lib/masking-types.ts              (FieldAccessRule, FieldAccessResult, HeldPermissionsInput, MaskStrategy)
   ├── lib/field-access-evaluator.ts     (evaluateFieldAccess — delegates checks to evaluatePermissionCheck)
   ├── lib/access-mask.pipe.ts           (AccessMaskPipe — standalone, pure: false)
   └── lib/mask-field.ts                 (maskField — computed() Signal helper)
```

- **Dependency Direction:** Unidirectional and acyclic (`types` → `evaluator` / `validator` → `store` → `services` / `directives` / `guards` / `testing`; `accesslens/masking` imports only from `'accesslens'` public API and `'@angular/core'`).
- **Internal Encapsulation:** `ImmutablePermissionSet`, `ACCESS_LENS_DEV_MODE`, and `AccessLensDiagnostics` are omitted from `projects/accesslens/src/public-api.ts` (`lines 1-65`), keeping internal implementation details private.

---

## 3. Public API Assessment

### Strengths
- Minimal, cohesive surface (`14` runtime symbols + `17` types in root `accesslens`; `3` runtime symbols + `7` types in `accesslens/masking`).
- Standalone-first Angular APIs (`HasPermissionDirective`, `AccessMaskPipe`, `permissionGuard`, `provideAccessLens`, `provideAccessLensTesting`).
- Clean separation between root authorization and optional `accesslens/masking`.

### Confirmed API & DX Issues

| ID | Category | File & Line | Finding | Severity | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **API-01** | Public API / Type Safety | `projects/accesslens/src/lib/services/accesslens.service.ts:46-188` & `store/permission-store.ts:230-341` | **Resolved (Phase 6.2):** Tightened public parameter contracts on `AccessLensService` and `PermissionStore`: `has(permission: PermissionToken)`, `check`/`checkResult`/`checkImmediate(config: PermissionCheck)`, `set`/`grant`/`revoke(PermissionToken \| readonly PermissionToken[])`, `setRoles`/`grantRole`/`revokeRole(string \| readonly string[])`, and `simulate(ReadonlySet<PermissionToken> \| readonly PermissionToken[], PermissionCheck)`. Runtime fail-closed and `TypeError` guards remain intact for untyped callers; 100% backward compatible for all valid TypeScript consumers (`accesslens-demo`, `README` examples), compile-time tightening only for invalid uncast inputs. Verified via `@ts-expect-error` + runtime tests (`170` library + `77` demo tests passing) and `dist/accesslens/types/accesslens.d.ts`. | **Medium** *(Resolved)* | Completed. |
| **API-02** | Public API / Type Safety | `projects/accesslens/src/lib/evaluator/permission-evaluator.ts:60-63` | **Resolved (Phase 6.4):** Replaced `ReadonlySet<PermissionToken> \| unknown` with `ReadonlySet<PermissionToken> \| readonly PermissionToken[]` on `evaluatePermissionCheck`, preserving runtime `normalizeHeldPermissions` fail-closed handling for untyped JS callers. Verified in `dist/accesslens/types/accesslens.d.ts:89` and `permission-evaluator.spec.ts` (`172` library + `77` demo tests passing). | **Low** *(Resolved)* | Completed. |
| **ARCH-02** | Signals / Performance & Docs | `projects/accesslens/src/lib/services/accesslens.service.ts:15,40-50`, `projects/accesslens/README.md:106,354-387,733`, `reports.component.ts:109,111` | **Resolved (Phase 6.3):** Verified that `has()`, `check()`, and `checkResult()` return `computed()` Signals; updated `AccessLensService` JSDoc, `projects/accesslens/README.md`, and `ReportsScreen` (`canExport`) to use class-field Signals instead of inline template `has(...)()` calls. | **Low** *(Resolved)* | Completed. |
| **DX-01** | Testing Utilities | `projects/accesslens/src/lib/testing.ts` | **Resolved (Phase 6.6):** Added exported `AccessLensTestingConfig` (extending `AccessLensConfig` with optional `initialRoles?: string \| readonly string[]`) to `provideAccessLensTesting(initialPermissions?, config?)`. Initial roles are seeded via `PermissionStore.setRoles(...)` (combining with `initialPermissions` as a union and preserving fail-closed validation), while keeping `initialRoles` out of production `AccessLensConfig`. Verified with 3 new unit tests in `projects/accesslens/src/lib/testing.spec.ts` (16/16 passing), full library (`175` passed) and demo (`77` passed) suites, production builds, and `dist/accesslens/types/accesslens.d.ts` exports. | **Low** | Documented `AccessLensTestingConfig` and `initialRoles` in `projects/accesslens/README.md`. |
| **PKG-01** | Package Documentation | `projects/accesslens/README.md:553-600` (`dist/accesslens/README.md`) | **Resolved (Phase 6.5):** Replaced relative monorepo links (`../../docs/guides/data-masking.md`, `../../projects/accesslens-demo/README.md`) with absolute GitHub URLs (`https://github.com/vandanarenuse/AccessLens/blob/master/...`) and added self-contained `accesslens/masking` usage (`AccessMaskPipe`, `maskField`, states, and strategies) directly in `projects/accesslens/README.md`. Verified `dist/accesslens` contents (`9` files, zero broken relative links). | **Low** *(Resolved)* | Completed. |

---

## 4. Security & Correctness Findings

- **Fail-Closed Evaluation (`permission-evaluator.ts:67-160`, `field-access-evaluator.ts:185-256`):** Null, undefined, non-object checks, empty arrays, whitespace tokens, invalid strategies, unknown roles, `when(context)` non-`true`/throws, and custom masker exceptions/non-`string` returns all fail closed (`granted: false` / `{ state: 'hidden', displayValue: '' }`).
- **Immutability & Prototype Safety (`permission-store.ts:24-166`, `permission-validator.ts:115-119,356-464`):** `ImmutablePermissionSet` isolates data in a module-private `WeakMap` and freezes instances; `roleMap` validation and runtime role mutations reject `__proto__`, `constructor`, and `prototype` and ignore inherited properties.
- **Diagnostics Privacy (`accesslens-config.ts:27-33,120-141`):** `AccessDeniedDiagnosticEvent` exposes only `source`, `reasonCode`, `strategy`, `missingCount`, and `matchedCount`—never tokens, values, user IDs, or URLs—and catches callback exceptions.
- **Route Guard Loop Protection (`permission.guard.ts:126-154`):** Compares primary outlet segments on parsed `UrlTree`s, blocking redirect loops even with query-parameter/fragment variations.

### Potential Risks (Informational)

| ID | Category | File & Line | Finding | Severity | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RISK-01** | Async Initialization UX | `projects/accesslens/src/lib/store/permission-store.ts:184-191` & `projects/accesslens/README.md` (`provideAppInitializer`) | **Documented & Verified (Phase 6.3):** Added `provideAppInitializer` async hydration guide (roles + direct permissions, fail-closed `clear()` on error, and logout reset) to `projects/accesslens/README.md` and verified ordering/fail-closed behavior in `accesslens.service.spec.ts` (`172` library tests + `77` demo tests passing). | **Informational** *(Documented)* | Completed. |
| **RISK-02** | Dual Injection Surface | `projects/accesslens/src/public-api.ts:55,58` | **Documented (Phase 7.1):** Exporting both `PermissionStore` and `AccessLensService` means callers injecting `PermissionStore.check()` bypass `AccessLensDiagnostics.reportDenial()`. Added explicit guidance in `projects/accesslens/README.md` recommending `AccessLensService` for application code while preserving `PermissionStore` for low-level Signal access. | **Informational** *(Documented)* | Completed. |
| **RISK-03** | Pipe Change Detection | `projects/accesslens/masking/src/lib/access-mask.pipe.ts:21` | **Documented (Phase 7.1):** `AccessMaskPipe` is `pure: false` for Zone/Zoneless signal reactivity; large tables with many bindings re-run `evaluateFieldAccess` on every CD cycle. Added explicit performance guidance in `docs/guides/data-masking.md` and `projects/accesslens/README.md` recommending `maskField()` (`computed()`) for large tables. | **Informational** *(Documented)* | Completed. |

---

## 5. Developer Experience Assessment

1. **Install & Register Providers:** Simple (`npm install accesslens`, `provideAccessLens({ roleMap, enableDevLogging, onAccessDenied })`). Zero extra runtime dependencies.
2. **Configure & Validate Permissions:** `validatePermissionConfiguration` and `validateRolePermissionMap` provide clear errors/warnings (`UNKNOWN_PERMISSION`, `EMPTY_ROLE_PERMISSION_MAP`, etc.).
3. **Directives & Routes:** `*hasPermission` (with `; strategy: 'any'; else ...`) and `permissionGuard({ permissions, strategy, redirectTo })` are ergonomic and idiomatic Angular.
4. **Field-Level Masking (`accesslens/masking`):** `AccessMaskPipe` and `maskField` are straightforward once imported, though `projects/accesslens/README.md` links to `docs/guides/data-masking.md` via a relative path (`PKG-01`).
5. **Unit Testing:** `provideAccessLensTesting` and `createAccessLensTestHarness` work well in `TestBed`, with `API-01` (weak `unknown` typing on `AccessLensService`) and `ARCH-02` (inline `has()()` template anti-pattern) being the main DX friction points.

---

## 6. Package Quality Assessment

- **Manifests (`projects/accesslens/package.json`, `ng-package.json`, `masking/ng-package.json`):** Clean `sideEffects: false`, `MIT` license, `tslib` only runtime dependency, Angular `^20.0.0 || ^21.0.0 || ^22.0.0` peer dependencies.
- **Exports & Declarations (`dist/accesslens/package.json`, `types/accesslens.d.ts`, `types/accesslens-masking.d.ts`):** Proper `.` and `./masking` export map with FESM2022 + `.d.ts` bundles, zero demo/test leakage (`9` files in `accesslens-0.5.0.tgz`), and verified across Angular 20, 21, and 22.

---

## 7. Prioritized Remediation Plan

1. **Priority 1 (Medium — `API-01`, Completed in Phase 6.2):** Tightened TypeScript parameter contracts on `AccessLensService` and `PermissionStore` (`170` library tests, `77` demo tests, production builds, and `git diff --check` passing).
2. **Priority 2 (Low — `ARCH-02`, `RISK-01`, `PKG-01` Completed in Phases 6.3–6.5):** Updated `accesslens.service.ts` JSDoc, `projects/accesslens/README.md`, and `ReportsScreen` to class-field Signals, documented `provideAppInitializer` async hydration, and made `projects/accesslens/README.md` self-contained with absolute GitHub URLs.
3. **Priority 3 (Low / Informational — `API-02`, `RISK-01`, & `DX-01` Completed):** Document `PermissionStore` vs `AccessLensService` guidance (`RISK-02`). `API-02` (`evaluatePermissionCheck`) was resolved in Phase 6.4, `RISK-01` (async hydration) was documented in Phase 6.3, and `DX-01` (`initialRoles` in `provideAccessLensTesting`) was resolved in Phase 6.6.

---

## 8. Top 3 Most Valuable Improvements for Angular Developer Adoption

1. **Strongly Type `AccessLensService` & `PermissionStore` Public Methods (`API-01`):** Restores full IDE autocomplete and compile-time error catching for `PermissionCheck` objects, tokens, and role names instead of erasing caller types to `unknown`.
2. **Fix Reactive Signal Template Guidance (`ARCH-02`) + Async Hydration Docs (`RISK-01`):** Prevents consumers from accidentally creating `computed()` Signals on every change-detection pass (`@if (accessLens.has('...')())`) and gives clear `provideAppInitializer` guidance for async backend permission loading.
3. **Make `projects/accesslens/README.md` Self-Contained for npm Consumers (`PKG-01`):** Replaces broken monorepo-relative links (`../../docs/guides/data-masking.md`) with full GitHub URLs and concise inline masking examples so developers installing from npmjs.com never hit dead documentation links.
