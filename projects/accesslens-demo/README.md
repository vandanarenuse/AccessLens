# AccessLens Demo Application (`accesslens-demo`)

Interactive Angular demo application showcasing **AccessLens** permission management, structural UI visibility (`*hasPermission`), functional route protection (`permissionGuard`), runtime role-to-permission resolution, and field-level data masking (`accesslens/masking`).

> **Security Notice:** Frontend permission checks, route guards, and role mappings are strictly User Experience (UX) controls. Backend APIs must independently authenticate and authorize all requests.

---

## Key Integrations

- **Global Role Map (`src/app/app.config.ts`):** Registers `provideAccessLens({ roleMap: DEMO_ROLE_MAP })` with `Admin`, `WorkforceManager` (`CONFIGURATION_A`), `AnalyticsLead` (`CONFIGURATION_B`), `Staff`, and `Guest` roles.
- **Two Application Configurations (`src/app/configs/permission-configs.ts`):**
  - `CONFIGURATION_A` (Workforce Operations): `employees:view`, `employees:create`, `reports:view`.
  - `CONFIGURATION_B` (Analytics & Compliance): `employees:view`, `reports:view`, `reports:export`.
- **Screens & Protected Route (`src/app/app.routes.ts`):**
  - `/dashboard` — Permission-aware overview and employee table visibility.
  - `/employees` — `*hasPermission` action gating (`employees:create`, `employees:edit`, `employees:delete`) and the **Sensitive Employee Data Display (`accessMask`)** table demonstrating `full`, `email`, and `last4` masking across fictional employee records (Name, Email, Phone, Salary) using `accesslens/masking`.
  - `/reports` — Report overview (`reports:view`) and CSV export gating (`reports:export`).
  - `/admin` — Guarded by `permissionGuard({ permissions: ['users:manage'], redirectTo: '/unauthorized' })`.
  - `/settings` — Live token matrix, `CONFIGURATION_A`/`CONFIGURATION_B` switcher, runtime role controls (`setRoles`, `grantRole`, `revokeRole`, `clearRoles`), direct permission toggles, and `clear()` logout reset.
  - `/unauthorized` — Reactive denied/granted status view.

---

## Switching Configurations & Roles

1. Open **Permission Settings** (`/settings`) or use the top-bar profile switcher (`Admin`, `Staff`, `Guest`).
2. Switch between **Configuration A (`WorkforceManager`)** and **Configuration B (`AnalyticsLead`)**, toggle individual roles (`Admin`, `WorkforceManager`, `AnalyticsLead`, `Staff`), or toggle individual permission tokens (`employees:edit`, `users:manage`, `settings:write`).
3. Navigate to **Employees** (`/employees`) to observe how Email (`any`), Phone (`last4`), and Salary (`all` vs `full` mask vs hidden `''`) update reactively.

> **Frontend-Only Security Limitation:** Data masking in `/employees` is strictly a client-side UX presentation control. Real applications must authorize and redact sensitive fields on the backend server before transmitting API payloads.

---

## Commands (from Workspace Root)

```powershell
.\node_modules\.bin\ng.cmd serve accesslens-demo
.\node_modules\.bin\ng.cmd test accesslens-demo --watch=false
.\node_modules\.bin\ng.cmd build accesslens-demo --configuration production
```
