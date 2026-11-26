# Changelog

All notable changes to the `accesslens` package will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
