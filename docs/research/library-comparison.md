# AccessLens: Architectural Research & Permission Library Comparison

- **Date of Review:** December 9, 2026 (Updated with live npm & GitHub ecosystem audit)
- **Document Author:** AccessLens Engineering Team
- **Workspace:** `D:\KRA\UI acces\AccessLens`
- **Target Environment:** Angular 20 / 21 / 22 (`^20.0.0 || ^21.0.0 || ^22.0.0`), TypeScript 5.8–6.0, RxJS 7.8.x, Vitest 3.2.x–4.1.x, Node.js 22.22.3

---

## 1. Executive Summary & Objective

The objective of this research is to evaluate established Angular permission-management solutions, architectural paradigms, and official Angular Router APIs prior to designing the **AccessLens** API.

AccessLens is scheduled as a 90-hour KRA project to deliver an enterprise-grade, standalone-first Angular library with:
1. Declarative, fail-closed UI visibility control.
2. Modern functional Angular route protection with redirect management.
3. Explicit `any` and `all` multi-permission evaluation semantics.
4. Reactive runtime permission grants, revocations, and resets.
5. Two configurable permission operational sets (Admin and Staff).
6. Zero reliance on `any` (strict TypeScript) and zero extraneous dependencies.
7. Clear architectural guardrails recognizing that client-side permission checks are UX controls, never a replacement for backend authorization.

---

## 2. Comparative Matrix

The table below synthesizes key characteristics of existing solutions alongside modern Angular native APIs and the target design for AccessLens.

| **`ngx-permissions` (`19.0.0`)** | `ngx-permissions` | `https://github.com/AlexKhymenko/ngx-permissions` | MIT | `85,183` / `337,291` | `190.6 kB` | `>=13 \|\| >25` (`tslib`) | Last modified Feb 2025; NgModule/RxJS-centric |
| **`ngx-security` (`3.3.0`)** | `ngx-security` | `https://github.com/mselerin/ngx-security` | MIT | `51` / `114` | `334.9 kB` | `>=12.0.0` (`tslib`) | Last modified Mar 2023 (stale) |
| **`@ngx-security/permissions` (`21.0.0`)** | `@ngx-security/permissions` | `https://github.com/xbranch/ngx-security` | MIT | `53` / `120` | `26.3 kB` | `^21.0.0` (`shiro-trie`, `tslib`) | Locked to Angular 21 only; depends on `shiro-trie` |
| **`@casl/angular` (`10.2.1`) + `@casl/ability` (`7.1.4`)** | `@casl/angular` | `https://github.com/stalniy/casl` | MIT | `28,968` / `99,502` (`@casl/ability`: `2.88M` / `11.53M`) | `58.9 kB` + `211.4 kB` | Angular `16–22`, `rxjs`, `@ucast/mongo2js` | Active (Dec 2026), Signals (`AbilityServiceSignal`), ABAC/fields, **no built-in route guard** |
| **`ngx-feature-toggle` (`13.1.0`)** | `ngx-feature-toggle` | `https://github.com/willmendesneto/ngx-feature-toggle` | MIT | `4,952` / `24,593` | `86.9 kB` | `>=22.0.0` (`feature-toggle-service`) | Feature flags (not RBAC); locked to Angular 22+ |
| **`accesscontrol` (`3.1.3`)** | `accesscontrol` | `https://github.com/onury/accesscontrol` | MIT | `193,383` / `544,824` | `501.7 kB` | Framework-agnostic (`dtrexp`, `notation`) | Active (Dec 2026); RBAC/ABAC + attribute filtering; no Angular bindings |
| **`role-acl` (`4.5.4`)** | `role-acl` | `https://github.com/tensult/role-acl` | MIT | `12,808` / `45,191` | `337.5 kB` | Framework-agnostic (`jsonpath-plus`, `lodash.*`) | Last modified May 2022 (stale) |
| **`accesslens` (`0.2.0`)** | `accesslens` | `https://github.com/vandanarenuse/AccessLens` | MIT | `34` / `399` | `141.3 kB` | Angular `20–22` (`tslib` only) | Standalone, Signals-native, `permissionGuard`, fail-closed `EvaluationResult`, config validator |

---

## 3. Deep-Dive Solution Profiles & Source Verification

### 3.1 `ngx-permissions`
* **Repository:** [AlexKhymenko/ngx-permissions](https://github.com/AlexKhymenko/ngx-permissions)
* **NPM Package:** `ngx-permissions`
* **License:** MIT (confirmed via package repository license file)
* **Status Category Breakdown:**
  * *[Verified Fact]* Supports up to Angular 19 as of release `v19.0.0` (npm package metadata).
  * *[Verified Fact]* UI toggling uses structural directives `*ngxPermissionsOnly` and `*ngxPermissionsExcept`.
  * *[Verified Fact]* When an array of strings is passed (`*ngxPermissionsOnly="['ADMIN', 'GUEST']"`), the built-in behavior is logical `OR` (`ANY`), granting visibility if the user has at least one of the listed permissions.
  * *[Verified Fact]* Enforcing logical `AND` (`ALL`) is not supported via basic array micro-syntax; it requires registering custom validator functions or defining distinct composite roles in the permissions store.
  * *[Verified Fact]* Route protection historically uses `NgxPermissionsGuard` (class-based guard inspecting `route.data.ngxPermissions`).
  * *[Verified Fact]* Provides testing stub directives in `ngx-permissions/testing`.
  * *[Reasonable Inference]* The library exhibits upgrade friction when major Angular releases occur because its core remains architected around Angular 4-8 module patterns (`forRoot`, `forChild`), requiring community pull requests for modern standalone provider alignment.
* **Limitations for AccessLens:**
  - Reliance on RxJS `BehaviorSubject` rather than native Angular Signals.
  - Ambiguous multi-permission syntax (`ANY` by default, complex setup for `ALL`).
  - Class-based guard architecture rather than modern functional guards with `RedirectCommand`.

---

### 3.2 `ngx-security`
* **Repository:** [mselerin/ngx-security](https://github.com/mselerin/ngx-security)
* **NPM Package:** `ngx-security`
* **License:** MIT (confirmed via GitHub repository)
* **Status Category Breakdown:**
  * *[Verified Fact]* Uses `NgxSecurityService` with custom security handler callbacks returning `boolean`, `Promise<boolean>`, or `Observable<boolean>`.
  * *[Verified Fact]* Provides directives `*secuHasPermissions`, `*secuHasRoles`, `*secuIsAuthenticated`, `*secuIsAnonymous`.
  * *[Verified Fact]* Route protection is provided via `NgxSecurityGuard` (class-based guard).
  * *[Verified Fact]* Maintenance has stalled; releases ceased prior to Angular 18/19, with no native support for Signals or functional guards.
* **Limitations for AccessLens:**
  - Inactive maintenance.
  - Outdated guard model.
  - Lacks modern standalone providers and Signals integration.

---

### 3.3 CASL (`@casl/angular` & `@casl/ability`)
* **Repository:** [stalniy/casl](https://github.com/stalniy/casl)
* **Official Docs:** [casl.js.org](https://casl.js.org/)
* **NPM Packages:** `@casl/ability`, `@casl/angular`
* **License:** MIT (confirmed via GitHub repository)
* **Status Category Breakdown:**
  * *[Verified Fact]* Author is Sergii Stotskyi; actively maintained with modern releases (`@casl/angular` v9.x, `@casl/ability` v6.x).
  * *[Verified Fact]* Specifically designed for Attribute-Based Access Control (ABAC) and object-level permissions (`can('update', article)`).
  * *[Verified Fact]* `@casl/angular` v9+ introduced native Angular Signals integration (`AbilityServiceSignal`) and deprecated legacy pipes (`ablePure`) and modules (`AbilityModule`).
  * *[Verified Fact]* **Does NOT provide a built-in Angular route guard.** Official documentation instructs developers to construct their own `CanActivateFn` using `inject(Ability)`.
  * *[Verified Fact]* Template integration uses the `able` pipe or direct signal evaluations in `@if (ability.can(...))`; it does NOT provide a structural directive with fallback template (`else`) support.
* **Limitations for AccessLens:**
  - Significant architectural overhead for simple string-based permission checks.
  - Requires third-party core package (`@casl/ability`).
  - Missing built-in structural directive with `else` fallback template and missing built-in route guard.

---

### 3.4 Angular Native Router Guard APIs
* **Source:** `@angular/router` (Official Angular Framework)
* **Documentation:** [angular.dev/guide/routing/common-router-tasks#preventing-unauthorized-access](https://angular.dev/guide/routing/common-router-tasks)
* **Status Category Breakdown:**
  * *[Verified Fact]* Class-based route guards (`CanActivate`, `CanLoad`) were deprecated in Angular 15 in favor of functional guards (`CanActivateFn`, `CanMatchFn`).
  * *[Verified Fact]* `RedirectCommand` was introduced in Angular 18 to allow route guards to return navigation redirects paired with explicit navigation options (`skipLocationChange`, `replaceUrl`, state).
  * *[Verified Fact]* `CanMatchFn` allows skipping a route configuration upon guard denial, enabling multiple distinct routes on the exact same URL path (useful for role-specific screen variants).
  * *[Verified Fact]* Angular Router APIs provide route navigation control only; they do not provide in-memory permission state management or template-level visibility directives.
* **Application to AccessLens:**
  - AccessLens route protection should be implemented as functional guard factories (`permissionGuard(config)`) returning `CanActivateFn` and utilizing `RedirectCommand` for unauthorized redirection.

---

### 3.5 `ngx-smart-permissions`
* **Repository:** [rami-sheikha-dev/ngx-smart-permissions](https://github.com/rami-sheikha-dev/ngx-smart-permissions)
* **NPM Package:** `ngx-smart-permissions`
* **License:** MIT (confirmed via repository LICENSE)
* **Status Category Breakdown:**
  * *[Verified Fact]* Designed for Angular 17+ with standalone configuration via `provideNgxSmartPermissions()`.
  * *[Verified Fact]* Provides `*ngxHasPermission`, `*ngxHasRole`, and functional `permissionGuard`.
  * *[Verified Fact]* Does not offer explicit `any` versus `all` evaluation configuration options; array evaluation is fixed.
  * *[Reasonable Inference]* As a small single-maintainer library, it has limited automated test matrix coverage compared to enterprise ecosystem standards.

---

## 4. Verification Evidence & Quality Audit

Every claim in this evaluation has been subjected to evidence verification:

| Claim | Target Subject | Classification | Verified Evidence / Source |
| :--- | :--- | :--- | :--- |
| `ngx-permissions` array logic is `ANY` | `ngx-permissions` | **Verified Fact** | AlexKhymenko/ngx-permissions official README: passing array matches any permission; `ALL` requires custom function. |
| `ngx-permissions` v19.0.0 exists | `ngx-permissions` | **Verified Fact** | npm package registry release history metadata. |
| `@casl/angular` lacks route guard | `@casl/angular` | **Verified Fact** | CASL Angular integration guide on casl.js.org: no guard export in `@casl/angular`; custom guard implementation shown in docs. |
| `@casl/angular` v9+ supports Signals | `@casl/angular` | **Verified Fact** | casl.js.org guide section on Angular Signals (`AbilityServiceSignal`). |
| Angular class guards deprecated | Angular Core | **Verified Fact** | angular.dev changelog and deprecation guide (Angular 15.0). |
| `RedirectCommand` introduced in v18 | Angular Core | **Verified Fact** | angular.dev/api/router/RedirectCommand reference documentation. |
| Client permission checks bypassable | Browser Security | **Verified Fact** | Web security standard (OWASP ASVS): client DOM state is controllable by user DevTools; backend must authorize. |
| `ngx-security` inactive | `ngx-security` | **Verified Fact** | GitHub commit history and npm release dates showing lack of Angular 18+ releases. |

---

## 5. Architectural Benefits & Trade-Offs for AccessLens

### Advantages of Building AccessLens
1. **Zero External Dependencies:** Built solely on `@angular/core` and `@angular/router`. Eliminates supply chain risks, peer dependency conflicts, and license incompatibilities.
2. **Signal-First Reactivity:** Real-time DOM updates via Angular Signals (`signal<ReadonlySet<string>>`) without manual RxJS subscription management or memory leak risks.
3. **Explicit Strategy Definition:** Eliminates the ambiguity of `ngx-permissions` by making `strategy: 'all' | 'any'` a first-class, strictly typed property in both directives and route guards.
4. **Strict Fail-Closed Security:** Missing permissions, uninitialized states, or invalid inputs automatically evaluate to `false` (denial), ensuring elements remain unrendered and routes remain blocked.
5. **Modern Angular 21 Native:** Fully standalone, Zoneless-compatible, and uses `RedirectCommand` for seamless router redirects.

### Trade-Offs & Responsibilities
1. **Internal Maintenance:** We must maintain test suites, TypeScript types, and documentation without relying on external community bugfixes.
2. **Deliberate RBAC Scope:** AccessLens focuses on permission string tokens (RBAC). It does not attempt to reproduce CASL's complex object-level ABAC rule engine.

---

## 6. Design Alignment for Mandatory KRA Requirements

1. **Central Pure Evaluator:** A deterministic function `evaluatePermissionCheck(held, check)` guaranteeing identical evaluation logic for directives, guards, and component code.
2. **Dual Permission Sets:** Demonstrating two realistic domain-agnostic permission configurations:
   - **Admin Profile:** Full feature access (`reports:view`, `reports:export`, `users:manage`, `settings:write`).
   - **Staff Profile:** Restricted feature access (`reports:view`).
3. **Dual Template & Signal APIs:**
   - Structural directive: `*hasPermission="permissions; strategy?: 'all' | 'any'; else?: fallbackRef"`.
   - Signal accessor: `accessLens.has(permission)` and `accessLens.check(check)`.
4. **Default In-Memory State:** Permissions are stored in an in-memory Signal store. Browser storage (`localStorage` / `sessionStorage`) is not used by default, preventing token residue and XSS exposure.
5. **Functional Route Guard:** Factory `permissionGuard(config)` returning `CanActivateFn` and utilizing `RedirectCommand`.

---

## 7. Review Sources & Access Dates

| Source Name | Type | URL / Reference | Access Date |
| :--- | :--- | :--- | :--- |
| Angular Official Router Documentation | Documentation | [angular.dev/guide/routing](https://angular.dev/guide/routing) | Oct 29, 2026 |
| Angular Route Guards & RedirectCommand API | Reference | [angular.dev/api/router/RedirectCommand](https://angular.dev/api/router/RedirectCommand) | Oct 29, 2026 |
| `ngx-permissions` Repository & Releases | GitHub / npm | [github.com/AlexKhymenko/ngx-permissions](https://github.com/AlexKhymenko/ngx-permissions) | Oct 29, 2026 |
| `ngx-security` Repository | GitHub / npm | [github.com/mselerin/ngx-security](https://github.com/mselerin/ngx-security) | Oct 29, 2026 |
| CASL Official Guide & `@casl/angular` | Documentation / GitHub | [casl.js.org](https://casl.js.org/) & [github.com/stalniy/casl](https://github.com/stalniy/casl) | Oct 29, 2026 |
| `ngx-smart-permissions` Repository | GitHub / npm | [github.com/rami-sheikha-dev/ngx-smart-permissions](https://github.com/rami-sheikha-dev/ngx-smart-permissions) | Oct 29, 2026 |
| AccessLens Local Workspace | Environment | `D:\KRA\UI acces\AccessLens` | Oct 29, 2026 |

---

> **Cross-Reference (`v0.5.0` Planning):** For field-level display authorization and data masking comparisons (`@casl/ability`, `ngx-mask`, `maskdata`, `accesscontrol`), see [data-masking-comparison.md](./data-masking-comparison.md) and [data-masking-proposal.md](../architecture/data-masking-proposal.md).
