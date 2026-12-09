# AccessLens 🔍

> Standalone Angular permission-management and route-protection library powered by Angular Signals.

[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-blue?logo=github)](https://github.com/vandanarenuse/AccessLens)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

- **Repository:** [https://github.com/vandanarenuse/AccessLens](https://github.com/vandanarenuse/AccessLens)
- **Issues & Bug Reports:** [https://github.com/vandanarenuse/AccessLens/issues](https://github.com/vandanarenuse/AccessLens/issues)

**AccessLens** is a reusable Angular library engineered for granular permission-based UI visibility, declarative route guards, and runtime permission state management with zero third-party dependencies beyond `@angular/core`, `@angular/common`, and `@angular/router`.

---

## 🛡️ Security Architecture Notice

> [!IMPORTANT]
> **Client-Side Authorization Disclaimer:**
> Frontend UI hiding (via `*hasPermission`) and route protection (via `permissionGuard`) are **User Experience (UX)** enhancements. They prevent unauthorized interface clutter and inadvertent navigation.
> 
> They **DO NOT** replace backend authorization. All backend API endpoints and microservices must independently authenticate and authorize every HTTP request using cryptographically verified server-side claims or session credentials.

---

## What Problem Does It Solve?

In Angular applications, permission checks often become fragmented across disparate services, untyped strings, or manual RxJS subscriptions that risk memory leaks.

AccessLens solves this with:
1. **Centralized Evaluation:** A single deterministic evaluation engine (`evaluatePermissionCheck`) shared across directives, route guards, and services.
2. **Signals-Native Reactivity:** Direct integration with Angular Signals, updating UI elements immediately when permissions are granted or revoked without requiring page reloads.
3. **Fail-Closed Security Posture:** Denies access by default if permission configurations are missing, uninitialized, empty, or malformed.
4. **Clean View Disposal:** Destroys protected DOM views and child components upon permission revocation, preventing unauthorized keyboard interaction or memory leaks.

---

## Who Is It For?

AccessLens is designed for developers building Angular applications that require:
- Conditional visibility of buttons, links, or sections based on user permissions.
- Route protection that safely redirects unauthorized users with loop prevention.
- In-memory role switching and runtime permission updates (e.g. multi-tenant dashboards, impersonation, or live policy changes).
- A strongly typed, testable permission system with dedicated testing providers (`provideAccessLensTesting`).

---

## Requirements / Compatibility

| Environment | Supported Version |
| :--- | :--- |
| **Angular (`@angular/core`, `@angular/common`, `@angular/router`)** | `^20.0.0 \|\| ^21.0.0 \|\| ^22.0.0` (Minimum: Angular 20) |
| **TypeScript** | `>= 5.8.0 < 6.1.0` (Angular 20/21/22 compatible) |
| **Node.js** | `>= 20.x` (`>= 22.22.3` required by Angular 22 CLI) |
| **Module Format** | ECMAScript Modules (ESM / FESM2022, Partial-Ivy) |

---

## Installation & Setup

### From npm / Package Registry (When Published)
```bash
npm install accesslens
```

### Local Workspace Consumption
In this repository, `projects/accesslens-demo` consumes the compiled library from `dist/accesslens`:
```bash
npx.cmd ng build accesslens
```

---

## Usage Guide

### 1. Template UI Visibility (`*hasPermission`)

Import `HasPermissionDirective` in your standalone component:

```typescript
import { Component } from '@angular/core';
import { HasPermissionDirective } from 'accesslens';

@Component({
  selector: 'app-reports-panel',
  standalone: true,
  imports: [HasPermissionDirective],
  templateUrl: './reports.html',
})
export class ReportsPanelComponent {}
```

#### Single Permission Check
```html
<button *hasPermission="'reports:export'">
  📥 Export CSV
</button>
```

#### Multiple Permissions with 'any' Strategy and Fallback Template
```html
<div *hasPermission="['reports:write', 'admin:access']; strategy: 'any'; else readOnlyView">
  <button class="btn-primary">Edit Report</button>
</div>

<ng-template #readOnlyView>
  <span class="badge">Read Only</span>
</ng-template>
```

---

### 2. Reactive Service & Signals (`AccessLensService`)

```typescript
import { Component, inject } from '@angular/core';
import { AccessLensService } from 'accesslens';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    @if (canManageUsers()) {
      <app-user-admin-widget />
    }
  `,
})
export class DashboardComponent {
  private readonly accessLens = inject(AccessLensService);

  // Reactive signal evaluated against store snapshot
  protected readonly canManageUsers = this.accessLens.has('users:manage');

  // Runtime grants and revocations
  public grantSuperuser(): void {
    this.accessLens.grant(['users:manage', 'settings:write']);
  }

  public onLogout(): void {
    this.accessLens.clear();
  }
}
```

---

### 3. Route Protection (`permissionGuard`)

Attach `permissionGuard` to protected routes in `app.routes.ts`:

```typescript
import { Routes } from '@angular/router';
import { permissionGuard } from 'accesslens';

export const routes: Routes = [
  {
    path: 'admin',
    loadComponent: () => import('./screens/admin/admin.component').then(m => m.AdminScreen),
    canActivate: [
      permissionGuard({
        permissions: ['users:manage'],
        strategy: 'all',
        redirectTo: '/unauthorized',
        replaceUrl: true,
      }),
    ],
  },
  {
    path: 'unauthorized',
    loadComponent: () => import('./screens/unauthorized/unauthorized.component').then(m => m.UnauthorizedScreen),
  },
];
```

---

### 4. Configuration Validation & Testing Support

```typescript
// 1. Pre-deployment configuration diagnostics
import { validatePermissionConfiguration } from 'accesslens';

const diagnostic = validatePermissionConfiguration({
  permissions: ['reports:view', 'reports:export'],
  strategy: 'all',
});
console.log(diagnostic.valid); // true

// 2. Angular TestBed testing provider & harness (harness available in v0.3.0)
import { TestBed } from '@angular/core/testing';
import { createAccessLensTestHarness, provideAccessLensTesting } from 'accesslens';

TestBed.configureTestingModule({
  providers: [
    provideAccessLensTesting(['reports:view', 'reports:export']),
  ],
});

const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
harness.grant('users:manage');
```

---

### 5. Field-Level Data Masking (`accesslens/masking`)

Import `AccessMaskPipe`, `maskField`, and `evaluateFieldAccess` from the `accesslens/masking` secondary entry point for presentation-only field masking (`full`, `email`, `last4`, or custom strategies) bound to `PermissionStore`:

```typescript
import { AccessMaskPipe, type FieldAccessRule } from 'accesslens/masking';

const emailRule: FieldAccessRule<unknown, string> = {
  full: 'pii:full',
  masked: 'pii:masked',
  strategy: 'email',
};
```

- **Full Guide:** [Data Masking Guide (`docs/guides/data-masking.md`)](docs/guides/data-masking.md)
- **Live Demo Reference:** [Employee Sensitive Data Display (`projects/accesslens-demo`)](projects/accesslens-demo/README.md) on `/employees`

---

## Demo Application

A complete Employee Management demo application is included in the workspace at `projects/accesslens-demo`:

```bash
# Serve the interactive demo application
npx.cmd ng serve
```

Navigate to `http://localhost:4200/` to test:
- **Role Profiles:** Switch between Admin (`employees:view`, `employees:create`, `employees:edit`, `employees:delete`, `reports:view`, `reports:export`, `users:manage`, `settings:write`), Staff (`employees:view`, `reports:view`), and Guest (`[]`).
- **Enterprise Sidebar Navigation:** Dashboard (`/dashboard`), Employees Directory (`/employees`), Reports (`/reports`), and Protected Admin Area (`/admin`).
- **Interactive UI Visibility:** Live conditional rendering of "Add New Employee", "Edit", and "Delete" buttons with accessible fallback templates and badges.
- **Field-Level Data Masking (`/employees`):** Live `accessMask` table demonstrating `full`, `email`, `last4`, and hidden (`''`) states across fictional employee records.
- **Route Guard Protection:** Automatic fail-closed redirect to `/unauthorized` when accessing `/admin` without `users:manage`.
- **Reactive Unauthorized Screen:** Real-time transition to green "Permission Available — Ready to Continue" when switching to Admin on `/unauthorized`.
- **Live Permission Revocation:** Revoke `users:manage` at runtime and observe immediate route guard denial on subsequent navigation.

---

## Verification & Testing

Execute the test suites and builds directly using npm command scripts:

```cmd
# 1. Run all 169 library unit tests
npx.cmd ng test accesslens --watch=false

# 2. Run all 68 demo application tests
npx.cmd ng test accesslens-demo --watch=false

# 3. Build library package (ng-packagr)
npx.cmd ng build accesslens

# 4. Build demo application
npx.cmd ng build accesslens-demo
```

### Reproducible Release Build (Angular 20 Partial-Ivy)

To ensure forward compatibility across Angular 20, 21, and 22 consumers, distributable npm packages are compiled using Angular 20 release tooling (`ng-packagr@20.3.2`, `@angular/compiler-cli@20.3.36`, `typescript@~5.8.3`) with Partial-Ivy compilation enabled (`projects/accesslens/tsconfig.lib.prod.json`):

```bash
ng-packagr -p projects/accesslens/ng-package.json -c projects/accesslens/tsconfig.lib.prod.json
cd dist/accesslens
npm pack
```

---

## License

MIT © 2026 Bluebenz Digitization
