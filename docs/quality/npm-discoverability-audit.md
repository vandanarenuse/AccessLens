# AccessLens `v0.5.0` — npm Discoverability & Competitive Metadata Audit

**Date:** December 9, 2026  
**Package:** `accesslens@0.5.0` ([npm](https://www.npmjs.com/package/accesslens))  
**Repository:** [https://github.com/vandanarenuse/AccessLens](https://github.com/vandanarenuse/AccessLens)  
**Audit Mode:** Read-only assessment completed; recommended metadata, README, and `LICENSE` packaging changes are implemented in the prepared `v0.5.1` candidate (`docs/quality/v0.5.1-preparation-report.md`, unpublished).

---

## 1. Executive Summary

`accesslens@0.5.0` is live on npm (`latest: 0.5.0`), verified across Angular 20, 21, and 22, and packages cleanly (`9` files, `64.1 kB` packed, `273.3 kB` unpacked, `0` production dependency vulnerabilities). However, its npm metadata (`description` and `keywords`) has not been updated since `v0.2.0`/`v0.3.0`: it omits **role-based access control (`roleMap`)** and **permission-based data masking (`accesslens/masking`)**, omits the `author` field in `projects/accesslens/package.json`, and does not include `LICENSE` inside the published tarball.

---

## 2. Current npm Metadata Audit (`npm view accesslens@0.5.0 --json`)

| Field | Current Value | Assessment | Recommendation |
| :--- | :--- | :--- | :--- |
| **name** | `"accesslens"` | Clean, memorable, distinct on npm (`npm search accesslens` returns `accesslens`, `aws-iam-accesslens`, `aws-iam-accesslens-mcp`). | Keep as-is. |
| **version / dist-tags** | `"0.5.0"` / `{ "latest": "0.5.0" }` | Accurate and synchronized with GitHub tag `v0.5.0`. | Keep as-is. |
| **description** | `"Lightweight Angular permission management and route protection library powered by Angular Signals."` | Accurate for `v0.2.0`, but **incomplete for `v0.5.0`** — omits RBAC/role resolution and `accesslens/masking` data masking. | Update for next release (see Section 4). |
| **keywords** (`8`) | `angular`, `permissions`, `authorization`, `route-protection`, `guards`, `signals`, `ui-visibility`, `rbac` | Misses high-intent search terms for `data-masking`, `field-masking`, `angular-signals`, `access-control`, `route-guards`, `role-based-access-control`, `angular-permissions`. | Expand to 14–16 focused, non-spammy keywords (see Section 3). |
| **repository** | `git+https://github.com/vandanarenuse/AccessLens.git` | Accurate and resolves properly. | Keep as-is. |
| **homepage** | `https://github.com/vandanarenuse/AccessLens` | Accurate and resolves properly. | Keep as-is. |
| **bugs** | `https://github.com/vandanarenuse/AccessLens/issues` | Accurate and resolves properly. | Keep as-is. |
| **license** | `"MIT"` | Accurate, though `LICENSE` file is at repo root and **not** copied into `projects/accesslens/` tarball. | Copy or reference `LICENSE` in `projects/accesslens/ng-package.json` assets in next release. |
| **author / maintainers** | `author`: *missing*; `maintainers`: `vandanasrenuse <vandana.renuse@bluebenz.com>` | Missing `author` field in `projects/accesslens/package.json` (README/LICENSE attribute `Bluebenz Digitization`). | Add `"author": "Bluebenz Digitization"` (or `"Vandana Renuse <vandana.renuse@bluebenz.com>"` per org preference) only if confirmed with owner. |
| **README rendering** | `40.3 kB` (`README.md`) | Portable links verified, but lines `806–808` contain 3 stray API table rows below `Migration Guide`, Installation line 64 still says `"Once published..."`, and `accesslens/masking` lacks an API Reference table. | Fix in `projects/accesslens/README.md` before next release. |
| **Size & contents** | `9` files (`64.1 kB` packed, `273.3 kB` unpacked) | Excellent footprint; clean `.` and `./masking` exports, `sideEffects: false`, `tslib` only runtime dep. | Keep as-is (plus `LICENSE` asset). |

---

## 3. Recommended Final Keywords (15 Focused Terms)

Retain strong existing terms, replace/refine weak generic terms (`guards` -> `route-guards`, `signals` -> `angular-signals`), and add role + masking terms without keyword stuffing:

```json
[
  "angular",
  "angular-permissions",
  "angular-signals",
  "angular-router",
  "permission-management",
  "authorization",
  "access-control",
  "rbac",
  "role-based-access-control",
  "route-guards",
  "permission-guards",
  "ui-permissions",
  "data-masking",
  "field-masking",
  "permission-based-masking"
]
```

*Excluded candidates (`guards`, `signals`, `role-permissions`, `sensitive-data-masking`, `frontend-authorization`):* overly broad single words (`guards`, `signals`) or redundant variants covered by `role-based-access-control`, `field-masking`/`data-masking`, and `authorization`.

---

## 4. Recommended Package Description

> `"Angular permission management and authorization library with Angular Signals, functional route guards, role-based access control (RBAC), and permission-based field data masking."`

Every capability named in this description is directly backed by exported `accesslens` (`AccessLensService`, `HasPermissionDirective`, `permissionGuard`, `AccessLensConfig.roleMap`) and `accesslens/masking` (`evaluateFieldAccess`, `AccessMaskPipe`, `maskField`) APIs.

---

## 5. Competitive Discoverability Comparison (Live npm Registry, Dec 2026)

| Package | Latest Version | Last Published | License | Runtime / Positioning Observations |
| :--- | :--- | :--- | :--- | :--- |
| **`ngx-permissions`** | `19.0.0` | Feb 2025 | `MIT` | Broad legacy keyword list (`angular2`–`angular8`, `rbac`, `acl`, `guard`, `router`); NgModule-era description; no Signals-first or field-masking APIs. |
| **`ngx-security`** | `3.3.0` | Mar 2023 | `MIT` | Unmaintained since 2023; broken Markdown badges rendered inside its npm `description` field. |
| **`@casl/angular`** | `10.2.1` | Dec 2026 | `MIT` | Actively maintained ABAC/isomorphic rules (`casl`, `angular`, `authorization`, `acl`, `permissions`); requires `@casl/ability`; no built-in Router `RedirectCommand` guard or PII field masking. |
| **`accesslens`** | **`0.5.0`** | **Dec 2026** | **`MIT`** | Signals-native standalone Angular `20–22` library, zero third-party runtime deps (`tslib` only), centralized fail-closed evaluator, RBAC `roleMap`, safe diagnostics, `TestBed` harness, and `accesslens/masking`. |

*Note:* Updating `accesslens` description and keywords on npm requires publishing a new package version (npm does not allow mutating published `0.5.0` metadata in place).
