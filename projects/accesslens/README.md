# AccessLens

A lightweight, standalone Angular permission-management and route-protection library powered by Angular Signals.

- **Repository:** [https://github.com/vandanarenuse/AccessLens](https://github.com/vandanarenuse/AccessLens)
- **Issues:** [https://github.com/vandanarenuse/AccessLens/issues](https://github.com/vandanarenuse/AccessLens/issues)

AccessLens provides declarative, fail-closed UI visibility controls, functional route guards with Angular Router `RedirectCommand` integration, and reactive state management with zero third-party dependencies beyond `@angular/core`, `@angular/common`, and `@angular/router`.

---

## What Problem Does It Solve?

Single Page Applications (SPAs) often struggle with permissions being scattered across inconsistent service calls, untyped strings, or manual subscriptions that leak memory.

AccessLens provides:
1. **Centralized Evaluation:** A single deterministic evaluation engine (`evaluatePermissionCheck`) shared across directives, route guards, and services to prevent divergence.
2. **Signals-Native Reactivity:** Direct integration with Angular Signals, updating UI elements immediately when permissions are granted or revoked without requiring page reloads or RxJS subscription management.
3. **Fail-Closed Security Posture:** Denies access by default if permission configurations are missing, uninitialized, empty, or malformed.
4. **Clean View Disposal:** Destroys protected DOM views and child components upon permission revocation, preventing unauthorized keyboard interaction or memory leaks.

---

## Who Is It For?

AccessLens is designed for developers building Angular applications that require:
- Conditional visibility of buttons, links, or sections based on user permissions.
- Route protection that safely redirects unauthorized users.
- In-memory role switching and runtime permission updates (e.g. multi-tenant dashboards, impersonation, or live policy changes).
- A strongly typed, testable permission system with zero external runtime bloat.

---

## Features

- **Permission-Based UI Visibility:** Declarative `*hasPermission` structural directive supporting reactive template rendering and `else` fallback templates.
- **Angular Route Protection:** Functional `permissionGuard` factory producing `CanActivateFn` with `RedirectCommand` redirection, redirect-loop prevention, and history control (`replaceUrl`, `skipLocationChange`).
- **`any` and `all` Permission Strategies:** Multi-permission evaluation supporting logical AND (`'all'`) and logical OR (`'any'`), strictly defaulting to `'all'` (fail-closed).
- **Runtime Permission Updates:** Atomic mutation methods (`grant`, `revoke`, `set`, `clear`) on `AccessLensService` and `PermissionStore` that instantly update all bound directives and reactive signals without page refreshes.
- **Centralized Permission Evaluation:** Single deterministic, pure evaluation function (`evaluatePermissionCheck`) shared across directives, guards, and services, preventing authorization logic divergence.
- **Fail-Closed Behavior:** Denies access (`granted: false`) by default when encountering missing permissions, uninitialized state, empty arrays, whitespace tokens, invalid strategies, or malformed input objects.
- **Angular Signals Native:** Computed boolean signals (`readonly canExport = this.accessLens.has('token');`) designed for modern Angular `@if (canExport())` template control flow.
- **Tamper-Resistant Snapshot Immutability:** Runtime permission sets are protected via module-scoped `WeakMap` encapsulation and frozen against prototype pollution (`Set.prototype.add.call`) and reflection inspection.
- **Strong TypeScript API:** Strict typings with zero `any`, providing autocomplete for strategies, tokens, configuration objects, and structured evaluation results.

---

## Requirements / Compatibility

AccessLens is built and verified for modern Angular applications:

| Environment | Supported Version |
| :--- | :--- |
| **Angular (`@angular/core`, `@angular/common`, `@angular/router`)** | `^20.0.0 \|\| ^21.0.0 \|\| ^22.0.0` (Minimum: Angular 20) |
| **TypeScript** | `>= 5.8.0 < 6.1.0` (compatible with Angular 20, 21, and 22) |
| **Node.js** | `>= 20.x` (`>= 22.22.3` required by Angular 22 CLI) |
| **Module Format** | ECMAScript Modules (ESM / FESM2022, Partial-Ivy compiled with Angular 20 tooling) |

---

## Installation

### From npm
Install `accesslens` from npm:

```bash
npm install accesslens
# or scoped to your organization:
# npm install @your-org/accesslens
```

### Local Workspace Consumption
In a multi-project Angular workspace (or via npm link / local package tarball):

```bash
# Build the library to dist/accesslens
npx ng build accesslens

# Install local package tarball if testing in an external consumer app:
# npm install ../path/to/dist/accesslens
```

---

## Quick Start

### 1. Import Standalone APIs

AccessLens is 100% standalone and does not require NgModules. Import the service, directive, or guard directly into your standalone components and route configs:

```typescript
import { Component, inject } from '@angular/core';
import { AccessLensService, HasPermissionDirective } from 'accesslens';

@Component({
  selector: 'app-employee-actions',
  standalone: true,
  imports: [HasPermissionDirective],
  template: `
    <!-- 1. Structural Directive -->
    <button *hasPermission="'employees:create'" (click)="onCreate()">
      Add Employee
    </button>

    <!-- 2. Modern Angular Control Flow with class-field Signals -->
    @if (canEdit()) {
      <button (click)="onEdit()">Edit Details</button>
    }
  `,
})
export class EmployeeActionsComponent {
  private readonly accessLens = inject(AccessLensService);
  protected readonly canEdit = this.accessLens.has('employees:edit');

  protected onCreate(): void {
    // Action implementation
  }

  protected onEdit(): void {
    // Action implementation
  }
}
```

### 2. Supply Initial Permissions

Supply held permissions (typically obtained from your backend authentication endpoint or JWT payload upon login) using `AccessLensService`:

```typescript
import { inject, Injectable } from '@angular/core';
import { AccessLensService } from 'accesslens';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly accessLens = inject(AccessLensService);

  public handleLoginSuccess(userClaims: { permissions: string[] }): void {
    // Replaces in-memory permissions with backend-verified tokens
    this.accessLens.set(userClaims.permissions);
  }

  public handleLogout(): void {
    // Resets permissions to an empty state
    this.accessLens.clear();
  }
}
```

---

## Permission Configuration

In AccessLens, a permission is represented by a `PermissionToken`: a non-empty, non-whitespace string identifier.

Standard hierarchical colon-delimited tokens are recommended:

- `employees:view` — Read access to workforce directory
- `employees:create` — Permission to create new employee records
- `employees:edit` — Permission to update existing employees
- `employees:delete` — Permission to delete employee records
- `reports:view` — Read access to operational and financial reports
- `reports:export` — Permission to export dataset records
- `users:manage` — System administration and user account management
- `settings:write` — Permission to modify organization system settings

Tokens are automatically trimmed of surrounding whitespace and deduplicated during evaluation.

---

## Permission Strategies

AccessLens supports two explicit evaluation strategies via `PermissionStrategy`:

### `all` (Default — Fail-Closed)

Requires **every** requested permission to be held. If even one requested token is absent, access is denied.

- **Condition:** `Permission A` **AND** `Permission B`
- **Result:** Allowed only when all tokens exist in the held set.
- **Reporting:** Missing tokens are returned in the structured evaluation result (`missing` array).

```typescript
// Denied if the user only holds 'reports:view'
accessLens.check({
  permissions: ['reports:view', 'reports:export'],
  strategy: 'all', // Optional; 'all' is the default strategy
});
```

### `any`

Requires **at least one** of the requested permissions to be held.

- **Condition:** `Permission A` **OR** `Permission B`
- **Result:** Allowed if any requested token matches held permissions.

```typescript
// Granted if the user holds either 'employees:view' OR 'admin:all'
accessLens.check({
  permissions: ['employees:view', 'admin:all'],
  strategy: 'any',
});
```

> [!NOTE]
> If `strategy` is omitted in any check configuration, AccessLens strictly defaults to `'all'` to ensure secure, fail-closed authorization.

---

## UI Visibility

The `HasPermissionDirective` (`*hasPermission`) controls template visibility based on runtime permissions.

### Basic Syntax

```html
<button *hasPermission="'employees:delete'" (click)="onDelete()">
  Delete Member
</button>
```

### Multi-Permission Checks with Fallback Template

Use array input, specify `strategy`, and bind an `else` template reference:

```html
<div *hasPermission="['reports:export', 'reports:view']; strategy: 'all'; else exportRestricted">
  <button class="btn btn-primary" (click)="onExport()">
    Download Financial Dataset
  </button>
</div>

<ng-template #exportRestricted>
  <div class="banner banner-muted" role="status">
    <p>Export requires both <code>reports:view</code> and <code>reports:export</code>.</p>
  </div>
</ng-template>
```

### Multi-Permission with `'any'` Strategy

```html
<div *hasPermission="['settings:write', 'users:manage']; strategy: 'any'; else readOnlyNotice">
  <button (click)="openConfigModal()">System Controls</button>
</div>

<ng-template #readOnlyNotice>
  <span>Read-only configuration view</span>
</ng-template>
```

### Runtime Revocation & Cleanup

When permissions are revoked at runtime:
1. The directive's reactive effect detects the state change immediately.
2. The protected embedded view is completely destroyed via `ViewContainerRef.clear()`.
3. Child components, DOM elements, and attached event listeners are disposed from memory, preventing memory leaks and stale interactions.
4. If configured, the `else` fallback template is rendered in its place.

---

## Route Protection

The `permissionGuard` function protects Angular Router navigation. It evaluates permissions via the Central Evaluator and utilizes Angular's `RedirectCommand` to handle unauthorized navigation.

### Route Configuration Example

```typescript
import { Routes } from '@angular/router';
import { permissionGuard } from 'accesslens';
import { AdminComponent } from './admin/admin.component';
import { UnauthorizedComponent } from './unauthorized/unauthorized.component';

export const routes: Routes = [
  {
    path: 'admin',
    component: AdminComponent,
    canActivate: [
      permissionGuard({
        permissions: ['users:manage'],
        redirectTo: '/unauthorized',
        replaceUrl: true, // Replaces browser history entry (defaults to true)
      }),
    ],
  },
  {
    path: 'unauthorized',
    component: UnauthorizedComponent,
  },
];
```

### Route Guard Configuration Options (`RoutePermissionConfig`)

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `permissions` | `PermissionToken \| readonly PermissionToken[]` | *(Required)* | One or more permission tokens required to activate the route. |
| `strategy` | `'all' \| 'any'` | `'all'` | Evaluation strategy for multiple permissions. |
| `redirectTo` | `string \| readonly unknown[]` | `undefined` | Optional redirect route. If omitted, navigation simply cancels (`false`). |
| `replaceUrl` | `boolean` | `true` | When `true`, replaces browser history entry to avoid back-button traps. |
| `skipLocationChange` | `boolean` | `false` | When `true`, navigates without altering the browser address bar. |

### Redirection & Security Behavior

- **Redirect Loop Prevention:** If the attempted URL matches the target `redirectTo` URL, `permissionGuard` cancels navigation (`false`) rather than issuing a `RedirectCommand`, preventing infinite redirect cycles.
- **Fail-Closed on Malformed Config:** If `permissions` is empty, whitespace, null, or malformed, the guard immediately denies access.
- **Token Redaction:** Permission tokens are never appended as query parameters to redirect URLs, protecting internal permission schemas from appearing in browser history or referrer headers.

---

## Runtime Permission Updates

`AccessLensService` provides synchronous, atomic methods to modify permissions at runtime:

```typescript
import { inject } from '@angular/core';
import { AccessLensService } from 'accesslens';

export class PermissionManager {
  private readonly accessLens = inject(AccessLensService);

  // Grant one or more permissions
  public unlockFeature(): void {
    this.accessLens.grant('employees:edit');
    // Or multiple:
    // this.accessLens.grant(['employees:edit', 'employees:delete']);
  }

  // Revoke one or more permissions
  public lockFeature(): void {
    this.accessLens.revoke('employees:delete');
  }

  // Replace entire permission set (e.g. role switch, profile load)
  public applyProfile(tokens: string[]): void {
    this.accessLens.set(tokens);
  }

  // Clear all permissions (e.g. user logout)
  public resetSession(): void {
    this.accessLens.clear();
  }
}
```

### Error Handling on Mutation
All mutation methods (`grant`, `revoke`, `set`) validate their inputs and throw a descriptive `TypeError` if any token is not a string or contains only whitespace.

---

## Permission State & Reactive Checks

`AccessLensService` provides reactive signals and immediate evaluation methods:

> [!NOTE]
> **`AccessLensService` vs `PermissionStore`:** Application components, guards, and services should generally inject `AccessLensService`, which adds `computed()` Signal helpers (`has()`, `check()`, `checkResult()`), `simulate()`, and denial diagnostics (`checkImmediate()`). `PermissionStore` is also publicly exported for low-level Signal integration (`permissions`, `roles`, and direct store mutations), where callers intentionally read `store.check()` directly without triggering `AccessLensService.checkImmediate()` diagnostics.

### `has(permission: PermissionToken): Signal<boolean>`
Returns a reactive, read-only `Signal<boolean>` indicating whether the single permission token is held. Safely returns `false` (fail-closed) if the input token is invalid.

> [!TIP]
> Always store the returned Signal from `has()`, `check()`, and `checkResult()` as a component class field (rather than calling `this.accessLens.has('...')()` inline in a template) so Angular creates each `computed()` Signal once instead of on every change-detection cycle.

```typescript
// In component:
readonly canViewReports = this.accessLens.has('reports:view');

// In template:
@if (canViewReports()) {
  <app-reports-summary />
}
```

### `check(config: PermissionCheck): Signal<boolean>`
Returns a reactive, read-only `Signal<boolean>` evaluating a `PermissionCheck` configuration against held permissions.

```typescript
readonly canManagePersonnel = this.accessLens.check({
  permissions: ['employees:edit', 'employees:delete'],
  strategy: 'all',
});
```

### `checkResult(config: PermissionCheck): Signal<EvaluationResult>`
Returns a reactive, read-only `Signal<EvaluationResult>` containing full diagnostic evaluation details:
- `granted: boolean` — Whether check passed.
- `strategy: PermissionStrategy` — Strategy used (`'all'` or `'any'`).
- `reasonCode: EvaluationReasonCode` — Stable diagnostic code.
- `matched: readonly PermissionToken[]` — Tokens that were held.
- `missing: readonly PermissionToken[]` — Tokens that were missing (when strategy is `'all'`).

### `checkImmediate(config: PermissionCheck): EvaluationResult`
Synchronous, immediate evaluation that does not create a Signal. Ideal for route guards, HTTP interceptors, and non-reactive TypeScript routines.

### `simulate(hypotheticalHeld: ReadonlySet<PermissionToken> | readonly PermissionToken[], checkConfig: PermissionCheck): EvaluationResult`
Evaluates a hypothetical permission check using the central evaluator without modifying, reading, or mutating the active in-memory permission store. Ideal for "what-if" administrative previews, access request approval flows, and testing.

```typescript
const sim = accessLens.simulate(['employees:view'], {
  permissions: ['employees:view', 'employees:edit'],
  strategy: 'all',
});
console.log(sim.granted); // false
console.log(sim.missing); // ['employees:edit']
```

### `snapshot(): ReadonlySet<PermissionToken>`
Returns a read-only, immutable snapshot of all currently held permissions. Direct mutation attempts on the snapshot fail with an error.

---

## Asynchronous Permission Hydration (`provideAppInitializer`)

`PermissionStore` starts empty (`0` permissions, `0` roles) and **fails closed** until populated. When permissions or roles are fetched asynchronously from a backend session endpoint (such as `/api/auth/me`) on application startup, use Angular's `provideAppInitializer` so the router and root UI wait for hydration before evaluating `permissionGuard` or rendering `*hasPermission` / `accessMask` views:

```typescript
import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import { provideRouter } from '@angular/router';
import { AccessLensService, provideAccessLens } from 'accesslens';
import { AuthSessionClient } from './auth-session.client';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideAccessLens({
      roleMap: {
        Admin: ['users:manage', 'reports:export'],
        Viewer: ['reports:view'],
      },
    }),
    provideAppInitializer(async () => {
      const accessLens = inject(AccessLensService);
      const authClient = inject(AuthSessionClient);

      try {
        const session = await authClient.loadCurrentSession();
        accessLens.setRoles(session.roles);
        accessLens.set(session.directPermissions);
      } catch {
        // Fail closed if session loading fails so protected routes and UI remain hidden
        accessLens.clear();
      }
    }),
  ],
};
```

- **No unauthorized UI flash:** Angular awaits the `provideAppInitializer` Promise before initial navigation (`permissionGuard`) and template rendering.
- **Fail-closed error handling:** Catching errors and calling `accessLens.clear()` leaves `0` permissions and `0` roles if the backend call fails or the user is unauthenticated.
- **Logout / session reset:** Call `accessLens.clear()` on logout to revoke both direct permissions and role-derived permissions immediately.

---

## Configuration Validation

AccessLens provides developer-focused permission configuration diagnostics via `validatePermissionConfiguration` and `validateRolePermissionMap` *(role-map & catalog validation added in `v0.3.0`)*.

This utility inspects permission check objects, route configurations, or role-to-permission maps and returns structured `errors` (`severity: 'error'`) and `warnings` (`severity: 'warning'`) without mutating inputs or modifying runtime permissions:

```typescript
import { validatePermissionConfiguration, validateRolePermissionMap } from 'accesslens';

const diagnostic = validatePermissionConfiguration(
  {
    permissions: ['reports:view', 'unknown:perm', 'reports:view'],
    strategy: 'all',
  },
  { knownPermissions: ['reports:view', 'reports:export'] }
);

if (!diagnostic.valid) {
  console.error('Configuration errors:', diagnostic.errors);
  // errors: [{ code: 'UNKNOWN_PERMISSION', severity: 'error', path: 'permissions[1]', token: 'unknown:perm', message: '...' }]
}

if (diagnostic.warnings.length > 0) {
  console.warn('Configuration warnings:', diagnostic.warnings);
  // warnings: [{ code: 'DUPLICATE_TOKEN', severity: 'warning', path: 'permissions[2]', token: 'reports:view', message: '...' }]
}

// Validate a static role-to-permission map (v0.3.0)
const roleDiagnostic = validateRolePermissionMap(
  {
    Admin: ['reports:view', 'reports:export'],
    Guest: [],
  },
  ['reports:view', 'reports:export']
);
// valid: true, warnings: [{ code: 'EMPTY_ROLE_PERMISSIONS', severity: 'warning', path: 'Guest', ... }]
// Note: empty maps ({}) emit 'EMPTY_ROLE_PERMISSION_MAP' warning; reserved prototype keys emit 'INVALID_ROLE_NAME' error.
```

---

## Safe Diagnostics & Global Configuration *(Added in `v0.3.0`)*

Register `provideAccessLens(config)` in your application providers to enable opt-in development logging or production denial telemetry callbacks (`onAccessDenied`):

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideAccessLens } from 'accesslens';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAccessLens({
      enableDevLogging: true, // Logs only when Angular isDevMode() is true (defaults to false)
      onAccessDenied: (event) => {
        // Safe metadata only: { source, reasonCode, strategy, missingCount, matchedCount }
        console.info('Authorization denied:', event.source, event.reasonCode);
      },
    }),
  ],
};
```

### Privacy & Architecture Guarantees
- **No Sensitive Data Emitted:** `AccessDeniedDiagnosticEvent` contains only `source` (`'directive' | 'guard' | 'service'`), `reasonCode`, `strategy`, `missingCount`, and `matchedCount`. Permission tokens, user IDs, route URLs, roles, and PII are never emitted.
- **Boundary-Only Reporting:** Diagnostics fire only at imperative/effect enforcement boundaries (`*hasPermission` on a new denied state, `permissionGuard` on denied navigation, and `AccessLensService.checkImmediate`). Pure reactive reads (`has()`, `check()`, `checkResult()`) and `simulate()` remain side-effect-free and never emit diagnostics.
- **Exception Isolation:** Exceptions thrown inside `onAccessDenied` are caught safely so diagnostics never disrupt navigation, rendering, or allow/deny outcomes.

---

## Runtime Role-to-Permission Resolution *(Added in `v0.4.0`)*

Configure `roleMap` via `provideAccessLens({ roleMap })` and manage active user roles reactively via `AccessLensService` or `PermissionStore` (`setRoles`, `grantRole`, `revokeRole`, `clearRoles`):

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideAccessLens, AccessLensService } from 'accesslens';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAccessLens({
      roleMap: {
        Admin: ['users.read', 'users.create'],
        Manager: ['users.read', 'reports.view'],
        Viewer: ['reports.view'],
      },
    }),
  ],
};

// In a component or auth effect:
accessLens.setRoles(['Manager']);     // resolves: users.read, reports.view
accessLens.grantRole('Admin');        // union: users.read, users.create, reports.view
accessLens.revokeRole('Admin');       // preserves users.read & reports.view from Manager
accessLens.clear();                   // logout: clears both roles and direct permissions
```

- **Fail-closed defaults:** Invalid `roleMap` configurations fail closed (zero role permissions), and unknown role names contribute zero permissions.
- **Shared evaluator:** Effective role permissions flow into `PermissionStore.permissions` and are evaluated exclusively through `evaluatePermissionCheck`.

---

## Field-Level Data Masking (`accesslens/masking`) *(Added in `v0.5.0`)*

The `accesslens/masking` secondary entry point provides presentation-only, fail-closed field display control (`evaluateFieldAccess`, `AccessMaskPipe`, and `maskField`) backed by `PermissionStore` and `evaluatePermissionCheck`.

- **States:** `'full'` (original formatted text), `'masked'` (transformed text), or `'hidden'` (`''` empty string on denied/invalid/thrown states).
- **Strategies:** Built-in `'full'` (default), `'email'`, `'last4'`, or custom `(value) => string` functions (caught exceptions and non-string outputs fail closed to `'hidden'`).
- **Template & Signal Integration:** Use `AccessMaskPipe` (`{{ phone() | accessMask: phoneRule }}`) in templates or `maskField(phone, phoneRule)` inside an injection context for a reactive `Signal<FieldAccessResult>`.

```typescript
import { Component, signal } from '@angular/core';
import { AccessMaskPipe, maskField, type FieldAccessRule } from 'accesslens/masking';

@Component({
  selector: 'app-contact-card',
  standalone: true,
  imports: [AccessMaskPipe],
  template: `
    <span>{{ phone() | accessMask: phoneRule }}</span>
    <span>{{ emailAccess().displayValue }}</span>
  `,
})
export class ContactCardComponent {
  readonly phone = signal('5550192834');
  readonly email = signal('alex@example.com');

  readonly phoneRule: FieldAccessRule<unknown, string> = {
    full: 'pii:full',
    masked: 'pii:masked',
    strategy: 'last4',
  };

  readonly emailRule: FieldAccessRule<unknown, string> = {
    full: { permissions: ['pii:full', 'audit:read'], strategy: 'all' },
    masked: { permissions: ['pii:masked', 'support:view'], strategy: 'any' },
    strategy: 'email',
  };

  readonly emailAccess = maskField(this.email, this.emailRule);
}
```

> [!NOTE]
> **Performance (`AccessMaskPipe` vs `maskField`):** `AccessMaskPipe` uses `pure: false` so template expressions update reactively when `PermissionStore.permissions()` changes in both Zone-based and Zoneless Angular. For simple cards or small views, `AccessMaskPipe` is concise and ergonomic; for large data tables or high-frequency change-detection views, prefer `maskField()` backed by a `computed()` Signal so `evaluateFieldAccess` only re-runs when permissions, roles, or field inputs actually change.

> [!IMPORTANT]
> Client-side masking is strictly a UI presentation control and does not replace server-side authorization or payload redaction.

- **Full Guide (Repository):** [Data Masking Guide](https://github.com/vandanarenuse/AccessLens/blob/master/docs/guides/data-masking.md)
- **Interactive Demo (Repository):** [Demo Application (`projects/accesslens-demo`)](https://github.com/vandanarenuse/AccessLens/blob/master/projects/accesslens-demo/README.md) (`/employees` screen)

---

## Testing Support

AccessLens exports `provideAccessLensTesting(initialPermissions?, config?)` and `createAccessLensTestHarness()` for isolated, realistic Angular `TestBed` testing backed by the real `PermissionStore` and central evaluator.

Pass `config.roleMap` and `config.initialRoles` to seed role-derived permissions alongside `initialPermissions` (combined as a union in `PermissionStore`):

```typescript
provideAccessLensTesting(['billing:export'], {
  roleMap: { Manager: ['employees:view', 'reports:view'] },
  initialRoles: ['Manager'],
});
```

### Provider Setup & Component Testing

```typescript
import { TestBed } from '@angular/core/testing';
import { provideAccessLensTesting } from 'accesslens';
import { EmployeeDirectoryComponent } from './employee-directory.component';

describe('EmployeeDirectoryComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeeDirectoryComponent],
      providers: [
        provideAccessLensTesting(['employees:view', 'employees:create'], {
          enableDevLogging: false,
        }),
      ],
    }).compileComponents();
  });

  it('renders create action for authorized user', () => {
    const fixture = TestBed.createComponent(EmployeeDirectoryComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.create-btn')).toBeTruthy();
  });
});
```

### Test Harness Usage (`createAccessLensTestHarness`)

`createAccessLensTestHarness()` must be called inside an Angular injection context (such as `TestBed.runInInjectionContext(...)`) so it binds directly to the active `PermissionStore`:

```typescript
import { TestBed } from '@angular/core/testing';
import { createAccessLensTestHarness, provideAccessLensTesting } from 'accesslens';

TestBed.configureTestingModule({
  providers: [provideAccessLensTesting(['reports:view'])],
});

const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());

// Evaluates 'any' vs 'all' through the central evaluator
expect(harness.check({ permissions: ['reports:view', 'reports:export'], strategy: 'all' })).toBe(false);
expect(harness.check({ permissions: ['reports:view', 'reports:export'], strategy: 'any' })).toBe(true);

// Runtime grant & revoke updates connected components and signals immediately
harness.grant('reports:export');
const result = harness.checkResult({ permissions: ['reports:view', 'reports:export'], strategy: 'all' });
expect(result.granted).toBe(true);
expect(result.matched).toEqual(['reports:view', 'reports:export']);

harness.revoke('reports:export');
harness.clear();
```

---

## Explainable Permission Decisions

Every permission check evaluation returns an `EvaluationResult` containing human-readable explanations and stable machine reason codes (`EvaluationReasonCode`):

```typescript
const result = accessLens.checkImmediate({
  permissions: ['reports:export'],
  strategy: 'all',
});

console.log(result.granted);    // false
console.log(result.reasonCode); // 'MISSING_PERMISSIONS'
console.log(result.matched);    // [] (added in v0.3.0)
console.log(result.missing);    // ['reports:export']
console.log(result.reason);     // 'One or more required permissions are not held.'
```

Supported reason codes:
- `'ACCESS_GRANTED'` — Check succeeded under the active strategy.
- `'MISSING_PERMISSIONS'` — Required tokens were not held (reported in `missing`).
- `'EMPTY_REQUESTED_PERMISSIONS'` — Requested permissions list was empty.
- `'INVALID_TOKEN'` — Requested token string was empty or contained only whitespace.
- `'INVALID_STRATEGY'` — Unsupported strategy specified.
- `'MALFORMED_CHECK'` — Check configuration was null, undefined, or missing the `permissions` field.

---

## Fail-Closed Behavior

Security by design requires that unauthorized access is never granted by omission, ambiguity, or malformed state. The Central Evaluator enforces fail-closed behavior across all scenarios:

| Input Scenario | Evaluation Result | Reason Code |
| :--- | :--- | :--- |
| **Missing / Undefined permissions** | `granted: false` | `'MALFORMED_CHECK'` |
| **Empty array `[]`** | `granted: false` | `'EMPTY_REQUESTED_PERMISSIONS'` |
| **Whitespace string `"   "`** | `granted: false` | `'INVALID_TOKEN'` |
| **Malformed check object (`null`, primitive)** | `granted: false` | `'MALFORMED_CHECK'` |
| **Invalid strategy string (`'xor'`)** | `granted: false` | `'INVALID_STRATEGY'` |
| **Uninitialized store** | `granted: false` | `'MISSING_PERMISSIONS'` |

---

## Security Considerations

> [!CAUTION]
> **Client-Side Authorization Disclaimer:**
> AccessLens provides frontend UI visibility and Angular navigation control. It is **NOT** a backend security boundary.
>
> All client-side code, in-memory Angular Signals, and browser DOM state can be inspected or modified by end users through browser developer tools.
>
> **Mandatory Backend Authorization:**
> Sensitive data, restricted REST/GraphQL endpoints, database mutations, and administrative tasks **MUST** be authorized independently by the server on every HTTP request using cryptographically verified authentication credentials (e.g., JWT signatures, session cookies).

---

## Example Application

A production-style reference implementation is provided in the repository under `projects/accesslens-demo`:

### Role Profiles Demonstrated
- **Administrator Profile (`ADMIN_PROFILE`):** Holds all 8 system permissions (`employees:view`, `employees:create`, `employees:edit`, `employees:delete`, `reports:view`, `reports:export`, `users:manage`, `settings:write`).
- **Staff Profile (`STAFF_PROFILE`):** Holds read-only operational permissions (`employees:view`, `reports:view`). Restricts modification controls and blocks administrative routes.
- **Guest Profile (`ANONYMOUS_PROFILE`):** Zero permissions held. Simulates unauthenticated session state.

### Demo Screens
- **`/dashboard`:** Enterprise metrics dashboard with live signal status telemetry.
- **`/employees`:** Workforce directory demonstrating granular button visibility (`View`, `Edit`, `Delete`) using `*hasPermission`.
- **`/reports`:** Analytics and data export showcase contrasting `strategy: 'all'` and `strategy: 'any'` policies.
- **`/admin`:** Protected administrative route guarded by `permissionGuard({ permissions: ['users:manage'], redirectTo: '/unauthorized' })`. Demonstrates mid-session runtime revocation and reactive UI retraction.
- **`/settings`:** Role switcher and live store diagnostic snapshot viewer.
- **`/unauthorized`:** Access restricted fallback screen that reactively detects when required permissions are restored.

---

## API Reference

All public APIs are exported directly from the package entry point:

| Export | Type | Purpose |
| :--- | :--- | :--- |
| `AccessLensService` | Service (`Injectable`) | Primary Angular facade exposing reactive Signals (`has`, `check`, `checkResult`), snapshot retrieval (`snapshot`, `rolesSnapshot`), and mutation methods (`grant`, `revoke`, `set`, `clear`, `setRoles`, `grantRole`, `revokeRole`, `clearRoles`). |
| `HasPermissionDirective` | Structural Directive | Standalone directive (`*hasPermission`) for conditional template rendering and fallback templates. |
| `permissionGuard` | Function (`Guard Factory`) | Creates functional `CanActivateFn` with `RedirectCommand` integration for route protection. |
| `PermissionStore` | Service (`Injectable`) | Reactive in-memory signal store managing immutable permission sets and active `roles` with WeakMap encapsulation (`set`, `grant`, `revoke`, `clear`, `setRoles`, `grantRole`, `revokeRole`, `clearRoles`). |
| `evaluatePermissionCheck` | Pure Function | Pure deterministic central evaluator validating held permissions against check configurations. |
| `validatePermissionConfiguration` | Function | Validates permission check or route configurations (with optional `knownPermissions` catalog in `v0.3.0`), returning structured errors and warnings. |
| `validateRolePermissionMap` *(added in v0.3.0)* | Function | Validates role-to-permission mappings against token rules and optional `knownPermissions` catalog. |
| `provideAccessLens` *(added in v0.3.0)* | Function (`Provider`) | Registers global `AccessLensConfig` for safe diagnostics and denial callbacks. |
| `ACCESS_LENS_CONFIG` *(added in v0.3.0)* | `InjectionToken` | Token providing `AccessLensConfig` (defaults to `{ enableDevLogging: false }`). |
| `provideAccessLensTesting` | Function (`Testing Provider`) | Configures `TestBed` with pre-seeded direct permissions and optional `AccessLensTestingConfig` (`roleMap`, `initialRoles`, diagnostics). |
| `AccessLensTestingConfig` | Interface | Extends `AccessLensConfig` with optional `initialRoles` for `provideAccessLensTesting`. |
| `createAccessLensTestHarness` *(added in v0.3.0)* | Function (`Testing Utility`) | Creates an `AccessLensTestHarness` bound to the active `PermissionStore` in an injection context. |
| `isValidPermissionToken` | Type Guard | Validates whether an unknown value is a non-empty, non-whitespace string token. |
| `isValidPermissionStrategy`| Type Guard | Validates whether an unknown value is `'all'` or `'any'`. |
| `PermissionToken` | Type Alias | Represents a permission token (`string`). |
| `PermissionStrategy` | Type Alias | Union type `'any' \| 'all'`. |
| `PermissionCheck` | Interface | Configuration object declaring `permissions` and optional `strategy`. |
| `EvaluationResult` | Interface | Structured outcome containing `granted`, `strategy`, `reasonCode`, `matched` *(v0.3.0)*, `missing`, and `reason`. |
| `EvaluationReasonCode` | Type Alias | Union of stable outcome reason codes. |
| `RoutePermissionConfig` | Interface | Route protection configuration for `permissionGuard`. |
| `ConfigurationValidationResult` | Interface | Diagnostic outcome containing `valid`, `errors`, `warnings`, `strategy`, and `normalizedTokens`. |
| `ConfigurationValidationIssue` | Interface | Specific validation problem with stable issue `code` and descriptive `message`. |
| `ValidationSeverity` *(added in v0.3.0)* | Type Alias | `'error' \| 'warning'`. |
| `PermissionValidationOptions` *(added in v0.3.0)* | Interface | Options for `validatePermissionConfiguration` (`knownPermissions`). |
| `RolePermissionMap` *(added in v0.3.0)* | Type Alias | `Readonly<Record<string, readonly PermissionToken[]>>`. |
| `RolePermissionValidationResult` *(added in v0.3.0)* | Interface | Structured outcome from `validateRolePermissionMap`. |
| `AccessLensConfig` *(added in v0.3.0)* | Interface | Configuration options (`enableDevLogging`, `onAccessDenied`, `roleMap`). |
| `AccessDeniedDiagnosticSource` *(added in v0.3.0)* | Type Alias | `'directive' \| 'guard' \| 'service'`. |
| `AccessDeniedDiagnosticEvent` *(added in v0.3.0)* | Interface | Safe denial metadata (`source`, `reasonCode`, `strategy`, `missingCount`, `matchedCount`). |
| `AccessLensTestHarness` *(added in v0.3.0)* | Interface | Strongly typed harness (`grant`, `revoke`, `setPermissions`, `clear`, `setRoles`, `grantRole`, `revokeRole`, `clearRoles`, `has`, `check`, `checkResult`). |

### Masking Entry Point (`accesslens/masking`)

| Export | Type | Purpose |
| :--- | :--- | :--- |
| `evaluateFieldAccess` | Pure Function | Evaluates `when(context)`, `full` vs `masked` permissions, and masking strategy (`full`, `email`, `last4`, or custom), returning a frozen `FieldAccessResult` (`'hidden'` -> `''` fail-closed). |
| `AccessMaskPipe` | Standalone Pipe (`accessMask`) | Reactive template pipe (`pure: false` for Zone and Zoneless Angular) returning plain-text `displayValue`. |
| `maskField` | Signal Helper | Injection-context function returning a reactive `Signal<FieldAccessResult>` bound to `PermissionStore` (recommended for large tables). |
| `FieldAccessRule` | Interface | Declares `full`, optional `masked`, `strategy`, and optional `when(context)` predicate for a field. |
| `FieldAccessResult` | Interface | Frozen result object containing `state` (`'full' \| 'masked' \| 'hidden'`) and `displayValue`. |
| `FieldDisplayState` | Type Alias | `'full' \| 'masked' \| 'hidden'`. |
| `BuiltInMaskStrategy` | Type Alias | `'full' \| 'email' \| 'last4'`. |
| `MaskStrategy` | Type Alias | `BuiltInMaskStrategy \| ((value: TValue) => string)`. |
| `FieldPermissionRequirement` | Interface | Permission requirement (`PermissionToken \| readonly PermissionToken[] \| PermissionCheck`) for `full` or `masked` access. |
| `HeldPermissionsInput` | Type Alias | `ReadonlySet<PermissionToken> \| readonly PermissionToken[]`. |

---

## Migration Guide (`0.3.x` → `0.5.0`)

Upgrading from `0.3.0` / `0.3.1` to `0.5.0` is **backward-compatible** for valid TypeScript callers:

1. **Tightened Public TypeScript Contracts (`AccessLensService`, `PermissionStore`, `evaluatePermissionCheck`):**
   - Public methods now accept strongly typed `PermissionToken`, `PermissionCheck`, `string | readonly string[]`, and `ReadonlySet<PermissionToken> | readonly PermissionToken[]` instead of `unknown`.
   - Valid TypeScript callers require no changes; callers passing intentionally untyped or invalid shapes must validate/narrow types at compile time (runtime fail-closed behavior for JS callers is unchanged).
2. **Optional Role-to-Permission Resolution:**
   - Configure `provideAccessLens({ roleMap })` and manage active roles via `setRoles`, `grantRole`, `revokeRole`, `clearRoles`, and `rolesSnapshot()` (combining as a union with direct permissions).
3. **Optional Field-Level Data Masking (`accesslens/masking`):**
   - Import `evaluateFieldAccess`, `AccessMaskPipe`, and `maskField` from `'accesslens/masking'` without increasing the root `'accesslens'` bundle.
4. **Testing Utilities (`AccessLensTestingConfig`):**
   - `provideAccessLensTesting(initialPermissions?, config?)` now accepts optional `initialRoles` alongside `roleMap`.

---

## Migration Guide (`0.2.0` → `0.3.0`)

> [!NOTE]
> `v0.3.0` is published and available on npm (`npm install accesslens@0.3.0`).

1. **`EvaluationResult.matched` (Source-Compatibility Notice):**
   - `EvaluationResult` now includes `readonly matched: readonly PermissionToken[]` (frozen at runtime, preserving request order without duplicates).
   - Callers reading `.granted`, `.missing`, `.reasonCode`, `.strategy`, or `.reason` require **no changes**.
   - External TypeScript tests or mocks that manually construct `EvaluationResult` object literals or assert whole-object equality (`toEqual({...})`) must include `matched: [...]`.
2. **`ConfigurationValidationIssue` Contract:**
   - Issues now include `readonly severity: 'error' | 'warning'` and optional `readonly path?: string`.
   - Callers reading `.valid`, `.errors`, `.warnings`, `.code`, `.message`, or `.normalizedTokens` require no changes; manual mock builders must include `severity`.
3. **Adopt New Capabilities (Optional):**
   - Pass `{ knownPermissions }` to `validatePermissionConfiguration(...)` or use `validateRolePermissionMap(...)`.
   - Register `provideAccessLens({ enableDevLogging, onAccessDenied })` in `ApplicationConfig` for safe denial telemetry.
   - Adopt `createAccessLensTestHarness()` inside `TestBed.runInInjectionContext(...)` for streamlined unit tests.

---

## Troubleshooting

### Directive content is not visible
- **Check Held Permissions:** Inspect held permissions by calling `accessLens.snapshot()`.
- **Verify Exact Token String:** Tokens are case-sensitive. Ensure requested token matches granted token (`'employees:view'` vs `'Employees:View'`).
- **Check Multi-Permission Strategy:** When passing multiple tokens (`['A', 'B']`), strategy defaults to `'all'`. If you only require one, add `; strategy: 'any'`.

### Route Guard immediately redirects to `/unauthorized`
- **Verify Granted Token:** Ensure `accessLens.set(...)` or `accessLens.grant(...)` was executed prior to navigation.
- **Inspect `redirectTo` Path:** Ensure the redirection path is configured in your router and does not match the protected route itself (to avoid redirect loops).

### Changes at runtime do not reflect in template
- **Verify Reactive Access:** Store the Signal returned by `has()`, `check()`, or `checkResult()` as a component class field (for example, `readonly canEdit = this.accessLens.has('token');`) and invoke it in the template: `@if (canEdit())`.

---

## Limitations

- **In-Memory State:** By default, AccessLens maintains permission state strictly in application memory (Angular Signals). A hard browser refresh clears in-memory state. Re-hydrate permissions on startup using `provideAppInitializer` (see [Asynchronous Permission Hydration](#asynchronous-permission-hydration-provideappinitializer)).
- **Frontend Scope:** Client-side permission evaluation does not replace server-side authorization.

---

## License

MIT © 2026 Bluebenz Digitization
