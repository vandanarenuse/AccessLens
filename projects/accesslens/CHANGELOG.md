# Changelog

All notable changes to the `accesslens` package will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
