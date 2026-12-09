# Changelog

All notable changes to the `accesslens` package will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.5.1] - 2026-12-09 (Prepared)

Metadata, packaging, documentation, and tooling-quality patch release (no runtime API or behavior changes over `0.5.0`).

### Changed
- **npm Metadata & Discoverability:** Updated `description` and `keywords` in `projects/accesslens/package.json` to cover Angular Signals, functional route guards, RBAC, and `accesslens/masking` field data masking.
- **LICENSE Packaging:** Included the root MIT `LICENSE` file in `projects/accesslens/ng-package.json` assets so `LICENSE` ships inside the npm tarball.
- **README Corrections:** Removed three misplaced API table rows below the `0.2.0 -> 0.3.0` migration guide, removed stale pre-publication wording, added a dedicated `accesslens/masking` API Reference table, and added `0.3.x -> 0.5.0` migration guidance.
- **Linting & Hygiene (`CS-01`):** Configured `angular-eslint@21.4.0` (`ng lint`) across `accesslens` and `accesslens-demo`, removing unused imports/variables and adding modal keyboard accessibility attributes in the demo.

## [0.5.0] - 2026-12-09

Permission-controlled field-level data masking (`accesslens/masking`) and runtime role-to-permission resolution (incorporating the unpublished `0.4.0` role-resolution milestone).

### Added
- **Data Masking Secondary Entry Point (`accesslens/masking`):** Added an Angular Package Format secondary entry point keeping the root `accesslens` bundle minimal, with exported types (`FieldDisplayState`, `BuiltInMaskStrategy`, `MaskStrategy`, `FieldPermissionRequirement`, `HeldPermissionsInput`, `FieldAccessRule`, `FieldAccessResult`).
- **Pure Field Evaluator (`evaluateFieldAccess`):** Added fail-closed field display evaluation delegating all permission checks to `evaluatePermissionCheck`, supporting `when(context)` eligibility predicates, `full` vs `masked` vs `hidden` (`''`) states, and frozen `FieldAccessResult` outputs.
- **Built-In & Custom Masking Strategies:** Added built-in `full`, `email`, and `last4` strategies (Unicode-safe, fail-closed on unsupported types) plus typed custom `(value) => string` masking strategies that fail closed to `'hidden'` (`''`) on thrown errors or non-string return values.
- **Reactive Angular Integrations (`AccessMaskPipe` & `maskField`):** Added standalone `AccessMaskPipe` (`accessMask`, `pure: false` for Zone and Zoneless reactivity) and the `maskField` Signal helper bound to `PermissionStore`.
- **Runtime Role-to-Permission Resolution (from unpublished `0.4.0`):** Includes `AccessLensConfig.roleMap`, `setRoles`, `grantRole`, `revokeRole`, `clearRoles`, `PermissionStore.roles`, and `AccessLensService.rolesSnapshot()` with fail-closed, prototype-safe resolution.
- **Type Safety, Hydration, & Testing DX (`v0.5.0` Refinement):**
  - Tightened public TypeScript parameter contracts on `AccessLensService`, `PermissionStore`, and `evaluatePermissionCheck` (`ReadonlySet<PermissionToken> | readonly PermissionToken[]`) while preserving runtime fail-closed validation.
  - Added `AccessLensTestingConfig` (extending `AccessLensConfig` with optional `initialRoles`) to `provideAccessLensTesting(initialPermissions?, config?)` so tests can seed combined initial permissions and role-derived permissions.
  - Updated `AccessLensService` JSDoc and README examples for class-field Signal usage (`has()`, `check()`, `checkResult()`), `provideAppInitializer` asynchronous hydration, and portable npm README links/masking examples.
- **Demo Integration & Workspace Verification:** Integrated field-level masking (`accesslens/masking`) into `accesslens-demo` (`/employees`) and verified both production builds plus **252 workspace tests** (`175` library tests across `11` files + `77` demo tests across `8` files). Prior `v0.5.0` Angular `20.3.36`, `21.2.27`, and `22.3.2` consumer verification passed on the pre-refinement tarball; cross-version consumer re-verification on a freshly rebuilt tarball is required prior to npm publication.

## [0.4.0] - 2026-12-09 (Unpublished; included in 0.5.0)

Runtime role-to-permission resolution, demo integration, and Angular 20/21/22 compatibility verification.

### Added
- **Runtime Role-to-Permission Resolution:** Extended `AccessLensConfig` with optional `roleMap` (`provideAccessLens({ roleMap })`) and added `setRoles`, `grantRole`, `revokeRole`, `clearRoles`, `PermissionStore.roles`, and `AccessLensService.rolesSnapshot()` across `PermissionStore`, `AccessLensService`, and `AccessLensTestHarness`.
- **Fail-Closed & Prototype-Safe Resolution:** Validated `roleMap` via `validateRolePermissionMap()` into an internal `ReadonlyMap` (failing closed to zero permissions on invalid maps or unknown roles, rejecting `__proto__`/`constructor`/`prototype`, preserving overlapping permissions across active roles, and clearing both roles and direct permissions on `clear()`).
- **Demo Integration & Cross-Version Verification:** Integrated `DEMO_ROLE_MAP` in `accesslens-demo` (`WorkforceManager`, `AnalyticsLead`, `Admin`, `Staff`, `Guest`) and verified production builds and role-resolution tests across Angular `20.3.36`, `21.2.27`, and `22.3.2`.

## [0.3.1] - 2026-12-09

### Documentation
- Corrected the published README migration guide to identify v0.3.0 as released.
- Removed outdated unreleased labels from v0.3.0 API and feature documentation.
- Updated the root README and architecture documentation to reflect the released v0.3.0 capabilities.

## [0.3.0] - 2026-12-09

Explainable evaluation, catalog/role-map validation, safe diagnostics, and test harness release supporting Angular 20, 21, and 22.

### Added
- **Explainable `EvaluationResult.matched`:** Added runtime-immutable (`Object.freeze`) `matched` array preserving request order without duplicates for both `'all'` and `'any'` strategies (`[]` on invalid/fail-closed inputs).
- **Catalog & Role-Map Validation:** Extended `validatePermissionConfiguration(config, { knownPermissions })` with `UNKNOWN_PERMISSION` detection and added `validateRolePermissionMap(roleMap, knownPermissions?)` with `severity` (`'error' | 'warning'`) and `path` metadata.
- **Global Configuration & Safe Diagnostics:** Added `provideAccessLens(config?)`, `ACCESS_LENS_CONFIG`, `AccessLensConfig`, and `AccessDeniedDiagnosticEvent` emitting non-sensitive metadata (`source`, `reasonCode`, `strategy`, `missingCount`, `matchedCount`) at directive, guard, and `checkImmediate()` boundaries.
- **Testing Harness:** Extended `provideAccessLensTesting(initialPermissions?, config?)` and added `createAccessLensTestHarness()` / `AccessLensTestHarness`.

### Breaking Source-Compatibility Notes (`0.2.0` → `0.3.0`)
- **`EvaluationResult.matched` (Required):** External TypeScript code that manually constructs `EvaluationResult` object literals or runs whole-object equality assertions must include `matched`.
- **`ConfigurationValidationIssue.severity` (Required):** External TypeScript code that manually constructs `ConfigurationValidationIssue` object literals must include `severity` (`'error' | 'warning'`).
- Verified against Angular `20.3.36`, `21.2.x`, and `22.3.2` using Angular 20 Partial-Ivy consumer builds (`4/4` consumer smoke tests passing per version; `133` library + `63` demo workspace tests passing).

## [0.2.0] - 2026-12-09

Multi-version Angular compatibility release supporting Angular 20, 21, and 22.

### Changed
- **Expanded Angular Compatibility:** Updated `peerDependencies` for `@angular/core`, `@angular/common`, and `@angular/router` to `^20.0.0 || ^21.0.0 || ^22.0.0` (supporting Angular 20, 21, and 22).
- **Angular 20 Partial-Ivy Release Build:** Compiled distributable package using Angular 20.3.36 tooling (`ng-packagr@20.3.2`, Partial-Ivy mode) for forward compatibility across Angular 20, 21, and 22 consumers.
- **Cross-Version Verification:** Verified `npm install`, `ng build`, and `ng test --watch=false` across Angular 20, 21, and 22 consumer applications using the same packaged tarball with zero public API breaking changes.
- **Licensing Attribution:** Updated public copyright attribution to `Bluebenz Digitization`.

## [0.1.0] - 2026-11-26

Initial release of AccessLens for Angular 21.

### Added
- **Signals-Native Permission Store (`PermissionStore`):** Reactive permission state management using Angular Signals with encapsulated, tamper-resistant in-memory state.
- **Service Layer (`AccessLensService`):** High-level permission queries (`has`, `check`, `checkResult`, `checkImmediate`, `simulate`, `snapshot`) and atomic runtime mutation operations (`grant`, `revoke`, `set`, `clear`).
- **UI Visibility Directive (`HasPermissionDirective`):** Structural directive (`*hasPermission`) with multi-permission evaluation, strategy selection (`'any'` or `'all'`), and fallback template support (`hasPermissionElse`).
- **Functional Route Guard (`permissionGuard`):** Angular Router `CanActivateFn` factory supporting declarative route permissions, `RedirectCommand` redirection, redirect-loop prevention, and navigation options (`replaceUrl`, `skipLocationChange`).
- **Deterministic Evaluator (`evaluatePermissionCheck`):** Shared pure evaluation engine enforcing fail-closed access control and returning structured evaluation results (`EvaluationResult`).
- **Configuration Validator (`validatePermissionConfiguration`):** Development diagnostic utility validating permission token strings and evaluation strategies.
- **Testing Utilities (`provideAccessLensTesting`):** Angular `TestBed` environment initializer for pre-seeding permissions in unit tests.
