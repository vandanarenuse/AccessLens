# AccessLens — Comprehensive Positive and Negative Test Report

**Date:** December 9, 2026  
**Target Version:** `accesslens@0.5.0` (release-prepared, unpublished)  
**Tarball Checksum (`accesslens-0.5.0.tgz`):** `847BE16005B8FCBD8A1558C24135DB827BF6C3571C98E9365F8C27936874A0E5` *(unchanged)*  
**Overall Verdict:** **Pass with Issues** *(All core authorization, role-resolution, route-protection, masking, and build checks `Passed`; 1 Low-severity demo branding test `Failed` at `app.spec.ts:69`; manual browser visual checks `Blocked` due to unavailable `chrome_devtools` MCP tools.)*

---

## 1. Testing Scope

Inspected and tested:
- **Core Library (`projects/accesslens`):** `evaluatePermissionCheck`, `PermissionStore` (including `ImmutablePermissionSet` and runtime `roleMap` resolution), `AccessLensService`, `HasPermissionDirective`, `permissionGuard`, `validatePermissionConfiguration`, `validateRolePermissionMap`, `provideAccessLens` / diagnostics, `provideAccessLensTesting`, and `createAccessLensTestHarness`.
- **Data Masking (`projects/accesslens/masking`):** `evaluateFieldAccess` (`full`, `email`, `last4`, custom strategies, `when(context)`), `AccessMaskPipe`, and `maskField` Signal helper.
- **Demo Application (`projects/accesslens-demo`):** `CONFIGURATION_A`, `CONFIGURATION_B`, `DEMO_ROLE_MAP`, `app.routes.ts`, and screens (`/dashboard`, `/employees`, `/reports`, `/admin`, `/settings`, `/unauthorized`).
- **New Coverage Added:** `projects/accesslens-demo/src/app/screens/reports/reports.component.spec.ts` (`5` tests covering positive and negative `/reports` cases).

---

## 2. Positive Test Scenarios & Results

### A. Permission Evaluation
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Single required permission granted | `permission-evaluator.spec.ts` | **Passed** |
| `any` succeeds when at least one permission held | `permission-evaluator.spec.ts`, `reports.component.spec.ts` | **Passed** |
| `all` succeeds when every required permission held | `permission-evaluator.spec.ts`, `reports.component.spec.ts` | **Passed** |
| Direct permissions work correctly | `permission-store.spec.ts`, `accesslens.service.spec.ts` | **Passed** |
| Role-derived permissions work correctly | `permission-store.spec.ts` (`roleMap`), `settings.component.spec.ts` | **Passed** |
| Direct and role-derived permissions combine as union | `permission-store.spec.ts`, `settings.component.spec.ts` | **Passed** |

### B. UI Visibility
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Top navigation & branding | `app.spec.ts:67` *(expected `'AccessLens Employee Management'` in `<h1>`, received `'Admina '`)* | **Failed** |
| Permitted buttons and actions visible (Employees, Admin, Reports) | `employees.component.spec.ts`, `admin.component.spec.ts`, `reports.component.spec.ts` | **Passed** |
| Employee information displayed when `employees:view` held | `dashboard.component.spec.ts`, `employees.component.spec.ts` | **Passed** |
| Reports displayed when `reports:view` granted | `reports.component.spec.ts`, `app.spec.ts` (Case 10) | **Passed** |
| UI updates reactively after granting a permission | `has-permission.directive.spec.ts`, `reports.component.spec.ts`, `app.spec.ts` | **Passed** |

### C. Route Protection
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| User with `users:manage` navigates to `/admin` | `app.spec.ts` (Case 2), `permission.guard.spec.ts` | **Passed** |
| Route accessible after runtime permission grant / Proceed click | `app.spec.ts` (Cases 2, 5, 9, 11) | **Passed** |

### D. Runtime Updates
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Granting/revoking a permission updates UI immediately | `has-permission.directive.spec.ts`, `reports.component.spec.ts`, `admin.component.spec.ts` | **Passed** |
| Granting a role updates effective permissions | `permission-store.spec.ts`, `settings.component.spec.ts`, `app.spec.ts` (Case 11) | **Passed** |
| Revoking a role preserves permissions provided by another role or direct grant | `permission-store.spec.ts`, `settings.component.spec.ts` | **Passed** |
| `clear()` resets both direct permissions and active roles | `permission-store.spec.ts`, `accesslens.service.spec.ts` | **Passed** |

### E. Data Masking (`accesslens/masking`)
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Full permission reveals original value | `field-access-evaluator.spec.ts`, `employees.component.spec.ts` | **Passed** |
| Masked permission applies `full`, `email`, and `last4` strategies | `field-access-evaluator.spec.ts`, `employees.component.spec.ts` | **Passed** |
| Custom masking strategies return formatted output | `field-access-evaluator.spec.ts` | **Passed** |
| `maskField` Signal helper & `AccessMaskPipe` update on runtime & role changes (Zone & Zoneless) | `masking-angular.spec.ts`, `employees.component.spec.ts` | **Passed** |

---

## 3. Negative Test Scenarios & Results

### A. Permission Evaluation & Validation
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Missing or unknown permission denies access | `permission-evaluator.spec.ts`, `permission-validator.spec.ts` | **Passed** |
| `all` fails when one required permission is missing | `permission-evaluator.spec.ts`, `reports.component.spec.ts` | **Passed** |
| `any` fails when no required permission is held | `permission-evaluator.spec.ts`, `reports.component.spec.ts` | **Passed** |
| Empty, null, malformed rules and invalid configurations fail closed | `permission-evaluator.spec.ts`, `permission-validator.spec.ts` | **Passed** |

### B. UI Visibility
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Unauthorized buttons/controls remain hidden (`employees:create/edit/delete`, `settings:write`) | `employees.component.spec.ts`, `admin.component.spec.ts` | **Passed** |
| Restricted reports & executive analytics remain hidden without `reports:export` | `reports.component.spec.ts`, `app.spec.ts` (Case 10) | **Passed** |
| Revoking a permission immediately removes previously visible controls | `has-permission.directive.spec.ts`, `admin.component.spec.ts`, `reports.component.spec.ts` | **Passed** |

### C. Route Protection
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Staff and Guest profiles blocked from `/admin` and redirected to `/unauthorized` | `app.spec.ts` (Cases 1, 5) | **Passed** |
| Direct URL navigation cannot bypass `permissionGuard`; revocation blocks subsequent navigation | `app.spec.ts` (Cases 4, 7, 9), `permission.guard.spec.ts` | **Passed** |
| Missing or invalid guard requirements fail closed | `permission.guard.spec.ts` | **Passed** |

### D. Runtime & Role Security
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Unknown roles and invalid `roleMap` configs grant zero permissions | `permission-store.spec.ts`, `permission-validator.spec.ts` | **Passed** |
| Reserved prototype keys (`__proto__`, `constructor`, `prototype`) and inherited properties rejected | `permission-validator.spec.ts`, `permission-store.spec.ts` | **Passed** |
| Diagnostic snapshots and denial events exclude raw sensitive values and tokens | `accesslens-config.spec.ts`, `settings.component.spec.ts` | **Passed** |

### E. Data Masking Negative & Fail-Closed Behaviour
| Scenario | Evidence | Status |
| :--- | :--- | :--- |
| Missing permissions or missing rules return `{ state: 'hidden', displayValue: '' }` | `field-access-evaluator.spec.ts`, `employees.component.spec.ts` | **Passed** |
| Invalid strategies, `when(context)` false/throw, custom strategy exceptions & non-string returns fail closed | `field-access-evaluator.spec.ts` | **Passed** |
| Short values (`<= 4` chars) are fully masked by `last4`; unsupported types (`NaN`, objects, arrays, invalid `Date`) fail closed | `field-access-evaluator.spec.ts` | **Passed** |
| Revoking full and masked permissions hides displayed values with zero DOM leakage | `masking-angular.spec.ts`, `employees.component.spec.ts` | **Passed** |

---

## 4. Automated Test Results

| Suite | Command | Result | Details | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Library (`accesslens`)** | `.\node_modules\.bin\ng.cmd test accesslens --watch=false` | `11` files, `169` passed, `0` failed | Vitest `4.1.12` | **Passed** |
| **Demo (`accesslens-demo`)** | `.\node_modules\.bin\ng.cmd test accesslens-demo --watch=false` | `7` files, `73` total: `72` passed, `1` failed | Vitest `4.1.12`; includes `5/5` new tests in `reports.component.spec.ts`; `1` failure at `app.spec.ts:69` | **Failed** |

---

## 5. Manual Browser Test Results

- **Status:** **Blocked** (Browser automation `chrome_devtools` MCP tools are unavailable in this session, so interactive visual browser verification at `1440 × 900` was not executed.)
- **Manual Verification Checklist (to execute in Chrome at `1440 × 900` after `ng serve accesslens-demo --port 4299`):**
  1. **Admin Profile:** Visit `/dashboard`, `/employees` (verify Add/Edit/Delete + unmasked Email/Phone/Salary), `/reports` (verify CSV Export + Executive Analytics + `ALL`/`ANY` pills), `/admin` (verify direct entry + member edit buttons), `/settings` (verify Configuration A/B, Role Resolution toggles, Grant All/Clear All, Snapshot JSON).
  2. **Staff Profile:** Verify `/employees` hides Add/Edit/Delete and masks Email/Phone while hiding Salary; verify `/reports` disables CSV Export and hides Executive Analytics; verify `/admin` redirects to `/unauthorized` (red Access Denied card); click `Switch Demo Profile to Admin & Open /admin` and confirm entry.
  3. **Guest Profile:** Verify `/dashboard`, `/employees`, `/reports` show restricted/fallback views with zero employee or salary data leakage; verify `/admin` redirects to `/unauthorized`.

---

## 6. Evidence Locations

- `projects/accesslens/src/lib/**/*.spec.ts` (`11` files, `169` tests)
- `projects/accesslens-demo/src/app/**/*.spec.ts` (`7` files, `73` tests, including newly added `projects/accesslens-demo/src/app/screens/reports/reports.component.spec.ts`)
- No screenshots were captured due to unavailable `chrome_devtools` MCP tools.

---

## 7. Defects & Severity

### `DEF-01` — Demo Sidebar Brand Subtitle Removed, Breaking `app.spec.ts:69`
- **Severity:** **Low** (UI branding / demo unit test mismatch; zero impact on `accesslens` authorization, masking, or route protection)
- **Scenario & Expected Result:** `app.spec.ts:69` (`should render the top branding and navigation`) expects `<h1>` (`compiled.querySelector('h1')?.textContent`) to contain `'AccessLens Employee Management'`.
- **Actual Result:** `AssertionError: expected 'Admina ' to contain 'AccessLens Employee Management'`.
- **Root Cause:** Uncommitted edit in `projects/accesslens-demo/src/app/app.html` line 7 changed `<h1 class="brand-title">Admina <span class="brand-sub">AccessLens Employee Management</span></h1>` to `<h1 class="brand-title">Admina </h1>`.
- **Proposed Fix (Separate Fix Phase):** Either restore `<span class="brand-sub">AccessLens Employee Management</span>` in `projects/accesslens-demo/src/app/app.html:7`, or update `projects/accesslens-demo/src/app/app.spec.ts:69` if `'Admina'`-only branding is intentional.

---

## 8. Build & Regression Results

- **Library Production Build (`ng build accesslens --configuration production`):** **Passed** (`4135ms`; built `accesslens` and `accesslens/masking`).
- **Demo Production Build (`ng build accesslens-demo --configuration production`):** **Passed** (`6.571s`, `399.25 kB` initial total).
- **Whitespace Check (`git diff --check`):** **Passed** (exit code `0`).
- **Prepared `v0.5.0` Tarball (`accesslens-0.5.0.tgz`):** SHA-256 `847BE16005B8FCBD8A1558C24135DB827BF6C3571C98E9365F8C27936874A0E5` *(unchanged)*.

---

## 9. Untested Areas & Limitations

- **Live Browser Rendering (`1440 × 900`):** Visual layout, CSS hover/focus states, and interactive clicks in Chrome were not executed due to missing `chrome_devtools` MCP tools (**Blocked**).
- **Backend Authorization:** AccessLens is strictly a client-side UX/presentation library; backend server-side authorization and API response redaction are out of scope and remain mandatory for production applications.

---

## 10. Overall Verdict

**Pass with Issues** — All `169/169` library tests, `72/73` demo tests (including `5/5` new `ReportsScreen` tests), and both production builds **Passed**. Resolve `DEF-01` (`app.html:7` vs `app.spec.ts:69`) and optionally perform the manual `1440 × 900` browser pass before committing/releasing.
