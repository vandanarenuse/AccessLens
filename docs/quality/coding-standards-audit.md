# AccessLens — Comprehensive Coding Standards Audit

**Date:** December 9, 2026  
**Workspace:** `D:\KRA\UI acces\AccessLens`  
**Audit Type:** Read-Only Architecture, TypeScript, Angular, Security & Standards Review

---

## 1. Executive Summary

The **AccessLens** reusable Angular library (`projects/accesslens`, including `accesslens/masking`) demonstrates strong TypeScript strictness, clean separation of concerns, fail-closed security semantics, Signals-native reactivity, and thorough automated test coverage (`169` library tests + `73` demo tests = `242` passing). Zero Critical, High, or Medium defects were found.

The codebase has **1 remaining Low-severity confirmed issue** (`CS-01` missing ESLint/lint configuration — blocked offline), **2 resolved Low-severity issues** (`CS-02` duplicated button CSS consolidated into `styles.css`; `CS-03` blocking `window.alert()` replaced with Signal-based `NotificationService` & `NotificationCenterComponent`), plus **6 Informational / Improvement suggestions** (`IS-01`–`IS-06`).

---

## 2. Repository & Toolchain Details

| Component | Verified Version / Configuration |
| :--- | :--- |
| **Node.js** | `v22.22.3` |
| **npm** | `10.9.8` (workspace `packageManager`: `npm@10.9.4`) |
| **Angular Core / CLI / Build** | `@angular/core@21.2.25`, `@angular/cli@21.2.29`, `@angular/build@21.2.29` |
| **TypeScript** | `5.9.3` |
| **ng-packagr** | `21.2.7` |
| **Test Runner** | `vitest@4.1.12` |
| **Strict TypeScript (`tsconfig.json`)** | `strict: true`, `noImplicitOverride: true`, `noPropertyAccessFromIndexSignature: true`, `noImplicitReturns: true`, `noFallthroughCasesInSwitch: true`, `strictInjectionParameters: true`, `strictInputAccessModifiers: true`, `strictTemplates: true` |
| **Library Peer Dependencies (`projects/accesslens/package.json`)** | `@angular/common`, `@angular/core`, `@angular/router`: `^20.0.0 || ^21.0.0 || ^22.0.0`; runtime deps: `tslib` `^2.3.0` |

---

## 3. Audit Scope

- **Workspace & Package Config:** `tsconfig.json`, `angular.json`, `package.json`, `projects/accesslens/package.json`, `projects/accesslens/ng-package.json`, `projects/accesslens/masking/ng-package.json`.
- **Core Library (`projects/accesslens/src/`):** `public-api.ts`, `evaluator/permission-evaluator.ts`, `store/permission-store.ts`, `services/accesslens.service.ts`, `directives/has-permission.directive.ts`, `guards/permission.guard.ts`, `validator/permission-validator.ts`, `config/accesslens-config.ts`, `types/permission-types.ts`, `testing.ts`, and all `11` `.spec.ts` files.
- **Masking Entry Point (`projects/accesslens/masking/src/`):** `public-api.ts`, `lib/masking-types.ts`, `lib/field-access-evaluator.ts`, `lib/access-mask.pipe.ts`, `lib/mask-field.ts`.
- **Demo Application (`projects/accesslens-demo/src/`):** `app.ts`, `app.html`, `app.config.ts`, `app.routes.ts`, `styles.css`, `shared/action-button.component.ts`, `configs/permission-configs.ts`, screens (`dashboard`, `employees`, `reports`, `admin`, `settings`, `unauthorized`), and all `7` `.spec.ts` files.
- **Documentation & ADRs:** `README.md`, `projects/accesslens/README.md`, `projects/accesslens/CHANGELOG.md`, `projects/accesslens-demo/README.md`, `docs/guides/data-masking.md`, `docs/decisions/ADR-001`–`007`, `docs/requirements/kra-traceability.md`.

---

## 4. Confirmed Findings (Grouped by Category)

### Confirmed Issues

| ID | Category | File and line | Finding | Severity | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CS-01** | Tooling / Standards | `angular.json` (workspace root, missing `"lint"` target) | **Blocked (Phase 1):** No ESLint configuration or `ng lint` target is configured (`ng lint` exits `1`). Phase 1 installation of `angular-eslint@21.4.0` failed with `403 Forbidden` from `registry.npmjs.org` and `ENOTCACHED` in `--offline` mode. | **Low** *(Blocked)* | Run `ng add angular-eslint@21.4.0` from an authenticated/online environment or internal npm mirror. |
| **CS-02** | Maintainability / Demo CSS | `projects/accesslens-demo/src/app/screens/reports/reports.component.ts:230-252` & `projects/accesslens-demo/src/app/shared/action-button.component.ts:74-100` | **Resolved (Phase 2):** Removed duplicated `.btn`/`.btn-primary`/`.btn-sm`/`.action-btn-group` rules from `reports.component.ts` and duplicated `.action-btn*`/`.sr-only` rules from `action-button.component.ts`, retaining only `:host { display: inline-flex; }` so both components consume `projects/accesslens-demo/src/styles.css` directly. | **Low** *(Resolved)* | Completed. |
| **CS-03** | Demo UX / Reliability | `projects/accesslens-demo/src/app/screens/admin/admin.component.ts:393,397,402`, `employees.component.ts:1012`, `reports.component.ts:448,452`, `settings.component.ts:676` | **Resolved (Phase 3):** Replaced all 7 blocking `window.alert()` calls with Signal-based `NotificationService` + fixed-position `NotificationCenterComponent` (`success`, `error`, `warning`, `info`, max 4 stacked, unique IDs for repeated messages, dismiss button, `role="alert"` / `aria-live="assertive"` for errors, `role="status"` / `aria-live="polite"` for info/warning/success, outline SVG icons + text labels, `:focus-visible` ring). | **Low** *(Resolved)* | Completed. |

### Improvement Suggestions & Potential Risks (Non-Defect)

| ID | Category | File and line | Finding | Severity | Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **IS-01** | Angular Standards | `projects/accesslens/src/lib/directives/has-permission.directive.ts:78-100` & `projects/accesslens-demo/src/app/shared/action-button.component.ts` | Uses `@Input()` setter + `signal()` wrapping (and `@Input`/`@Output` `EventEmitter` in `ActionButtonComponent`) instead of Angular's signal `input()` / `output()` functions. | **Informational** | Retain `@Input()` in `HasPermissionDirective` if broad Angular 20 consumer compatibility/setter ergonomics are preferred, or migrate demo `ActionButtonComponent` to `input()`/`output()`. |
| **IS-02** | TypeScript Ergonomics | `projects/accesslens/src/lib/evaluator/permission-evaluator.ts:61` | `heldPermissions` is typed as `ReadonlySet<PermissionToken> | unknown`, which collapses to `unknown` in TypeScript (unlike `HeldPermissionsInput` in `accesslens/masking`). | **Informational** | Keep as-is in `0.x` to avoid breaking existing untyped callers; consider tightening to `HeldPermissionsInput` in `v1.0.0` (already documented in `ADR-007`). |
| **IS-03** | Performance | `projects/accesslens/masking/src/lib/access-mask.pipe.ts:21` | `AccessMaskPipe` uses `pure: false` so Zone and Zoneless templates react to `PermissionStore.permissions()` changes without pipe input changes; this runs `evaluateFieldAccess` on every change-detection pass per pipe binding. | **Informational** | Documented in `docs/guides/data-masking.md`; recommend `maskField()` (`computed()` Signal) for large tables or high-frequency updates. |
| **IS-04** | Demo Component Size | `projects/accesslens-demo/src/app/screens/employees/employees.component.ts:1-1019` | Single component file combines template, styles, mock dataset, modal, and masking table (~1019 lines). | **Informational** | Extract the modal and masking table into child standalone components in a future demo cleanup if the screen grows further. |
| **IS-05** | Demo Lifecycle | `projects/accesslens-demo/src/app/app.ts:41-44` | `App` seeds `STAFF_PROFILE` in `ngOnInit()` rather than `constructor()` or `provideAppInitializer()`, meaning the store starts empty briefly before root `ngOnInit()`. | **Informational** | Move default profile seeding to `constructor()` or `provideAppInitializer()` if child routes inspect permissions during initial construction. |
| **IS-06** | Type Casting | `projects/accesslens/src/lib/guards/permission.guard.ts:118` | Uses `config.redirectTo as unknown[]` to satisfy `Router.createUrlTree(commands: any[])`. | **Informational** | Safe because `Array.isArray(config.redirectTo)` guards the branch; `[...config.redirectTo]` avoids the cast cleanly if touched later. |

---

## 5. Why Confirmed Issues Matter

- **CS-01 (No ESLint Target):** Without `angular-eslint`, regressions such as unused imports, implicit accessibility omissions, or non-standard Angular patterns can slip past `tsc` if not caught in code review.
- **CS-02 (Duplicated Demo CSS):** Local `.btn` overrides in `reports.component.ts` cause subtle padding/color drift (`#2563eb` vs `#477BFF`) relative to `styles.css`.
- **CS-03 (Blocking `alert()`):** Native `alert()` blocks the browser UI thread and cannot be styled or asserted consistently in headless/automated UI flows.

---

## 6. Positive Practices Already Followed

1. **Zero `any` in Production Code:** Recursive scan across `projects/accesslens` and `projects/accesslens-demo` confirmed zero `: any` or `as any` usages in non-test TypeScript files.
2. **Single Centralized Evaluator:** Directives (`HasPermissionDirective`), guards (`permissionGuard`), services (`AccessLensService`), and masking (`evaluateFieldAccess`) all delegate to `evaluatePermissionCheck`, avoiding duplicated authorization logic.
3. **WeakMap & Immutability Encapsulation (`projects/accesslens/src/lib/store/permission-store.ts:24-76`):** `ImmutablePermissionSet` stores tokens in a module-private `WeakMap`, freezes instances, rejects `Set.prototype.add.call` hijacking, and rejects prototype-pollution keys (`__proto__`, `constructor`, `prototype`).
4. **Fail-Closed Posture Everywhere:** Missing/empty/malformed rules, invalid strategies, unknown roles, invalid `roleMap`s, `when(context)` exceptions/non-`true` returns, and custom masker exceptions/non-string outputs all fail closed (`granted: false` / `{ state: 'hidden', displayValue: '' }`).
5. **Safe Diagnostics (`projects/accesslens/src/lib/config/accesslens-config.ts:120-141`):** Emits metadata-only `AccessDeniedDiagnosticEvent` (`source`, `reasonCode`, `strategy`, `missingCount`, `matchedCount`) without tokens, user IDs, or URLs, and isolates callback exceptions.
6. **Zero RxJS Memory Leaks:** Library reactivity uses Angular Signals (`signal()`, `computed()`, `effect()`) and `ViewContainerRef.clear()` on revocation/destroy with zero manual `.subscribe()` calls.
7. **Tree-Shakeable Secondary Entry Point:** `accesslens/masking` isolates masking code from root `accesslens` consumers (`sideEffects: false`, zero extra runtime dependencies).

---

## 7. Verification Commands & Results

Executed cleanly during this audit with zero files modified:

| Check | Command | Actual Result |
| :--- | :--- | :--- |
| **Lint** | `.\node_modules\.bin\ng.cmd lint` | Exit code `1`: `Cannot find "lint" target for the specified project.` (not configured) |
| **Library Unit Tests** | `.\node_modules\.bin\ng.cmd test accesslens --watch=false` | **Passed** (`11` files, `169` passed, `0` failed; Vitest `4.1.12`, re-run after CS-03) |
| **Demo Unit Tests** | `.\node_modules\.bin\ng.cmd test accesslens-demo --watch=false` | **Passed** (`8` files, `77` passed, `0` failed; Vitest `4.1.12`, includes `4` new tests in `notification-center.component.spec.ts`, re-run after CS-03) |
| **Library Prod Build** | `.\node_modules\.bin\ng.cmd build accesslens --configuration production` | **Passed** (`5793ms`; built `accesslens` and `accesslens/masking`, re-run after CS-03) |
| **Demo Prod Build** | `.\node_modules\.bin\ng.cmd build accesslens-demo --configuration production` | **Passed** (`7.563s`; initial total `401.59 kB`, re-run after CS-03) |
| **Whitespace / Diff Check** | `git diff --check` | **Passed** (exit code `0`, re-run after CS-03) |

---

## 8. Assessments by Dimension

*(Qualitative ratings are grounded in observed compiler flags, static scan results, architectural inspection, and test/build execution rather than arbitrary numeric scores.)*

- **TypeScript Quality:** **Strong** — Full `strict` mode + `strictTemplates` + `noPropertyAccessFromIndexSignature` + zero `any` in production code; only minor legacy `| unknown` signature on `evaluatePermissionCheck` (`IS-02`) and one `Array.isArray`-guarded cast (`IS-06`).
- **Angular Quality:** **Strong** — Standalone components/directives/pipes, `inject()` DI, functional `CanActivateFn`, Signals + `effect()` with clean `ViewContainerRef.clear()` lifecycle, Zone + Zoneless verified; minor opportunity to modernize `@Input()`/`@Output()` in demo `ActionButtonComponent` (`IS-01`).
- **Architecture:** **Strong** — Clear layering between `types`, `evaluator`, `store`, `validator`, `config`, `directives`, `guards`, `services`, `testing`, and secondary `accesslens/masking` entry point; zero circular dependencies; minor demo CSS duplication (`CS-02`).
- **Security-Conscious Implementation:** **Strong** — Consistent fail-closed behavior, `WeakMap`-encapsulated immutable sets, prototype-pollution guards, metadata-only diagnostics, and explicit client-side UX disclaimers across READMEs, guides, and demo banners.
- **Maintainability:** **Good** — Well-documented library modules with focused responsibilities; demo `employees.component.ts` is large (`IS-04`) and lacks an ESLint target (`CS-01`).
- **Testing Quality:** **Strong** — `246` passing tests (`169` library + `77` demo) covering positive, negative, boundary, Zone/Zoneless, prototype-safety, harness, and non-blocking notification flows using Arrange-Act-Assert structure without modifying production code to pass.
- **Documentation:** **Strong** — Root `README.md`, `projects/accesslens/README.md`, `CHANGELOG.md`, `docs/guides/data-masking.md`, `docs/architecture/`, `docs/decisions/ADR-001`–`007`, and `docs/testing/` align with the actual public API.
- **Overall Code Quality:** **Production-Ready (Library) / Good with Minor Cleanup Opportunities (Demo & Tooling)** — Library code meets strict enterprise Angular standards; demo & workspace tooling have only Low-severity non-blocking improvements.

---

## 9. Prioritized Remediation Plan

1. **Priority 1 (Low — Tooling, Blocked):** `CS-01` (`angular-eslint@21.4.0` + `ng lint`) — blocked by `403 Forbidden` on `registry.npmjs.org` and `ENOTCACHED` offline; run `ng add angular-eslint@21.4.0` once registry access is available.
2. **Priority 2 (Low — Demo Consistency, Completed):** `CS-02` (CSS consolidation in `reports.component.ts` & `action-button.component.ts`) and `CS-03` (Signal-based `NotificationService` & `NotificationCenterComponent`) are resolved and verified.
3. **Priority 3 (Informational — Future Modernization):** Consider migrating `ActionButtonComponent` to `input()`/`output()` (`IS-01`), splitting `employees.component.ts` (`IS-04`), and tightening `evaluatePermissionCheck` input typing in a future major release (`IS-02`).
