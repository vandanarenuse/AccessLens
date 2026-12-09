# AccessLens Data Masking Guide (`accesslens/masking`)

> [!IMPORTANT]
> **Security Boundary Notice:**
> Client-side data masking (`accesslens/masking`) is strictly a **UI/UX presentation control** and **NOT a security boundary**.
> It does not protect raw data that has already been transmitted to the browser. Backend APIs must independently authorize every request and redact or omit unauthorized fields before sending responses.

---

## 1. Installation & Secondary Entry Point

`accesslens/masking` is distributed as a secondary entry point inside the `accesslens` package with zero third-party runtime dependencies beyond Angular (`@angular/core`, `@angular/common`, `@angular/router`) and `tslib`.

- **Supported Angular versions:** `^20.0.0 || ^21.0.0 || ^22.0.0` (verified on Angular 20, 21, and 22 targets)
- **TypeScript:** `>= 5.8.0 < 6.1.0`

```bash
npm install accesslens
```

Import masking APIs from the secondary entry point:

```typescript
import {
  AccessMaskPipe,
  evaluateFieldAccess,
  maskField,
  type FieldAccessResult,
  type FieldAccessRule,
} from 'accesslens/masking';
```

> [!NOTE]
> **Release Status:** `accesslens/masking` is introduced in `accesslens@0.5.0`.

---

## 2. Public API & Exported Types

All exports of `accesslens/masking` (`projects/accesslens/masking/src/public-api.ts`):

| Export | Kind | Description |
| :--- | :--- | :--- |
| `evaluateFieldAccess` | Function | Pure, fail-closed evaluator returning a frozen `FieldAccessResult`. |
| `AccessMaskPipe` | Standalone Pipe (`accessMask`) | Reactive Angular template pipe (`pure: false`) bound to `PermissionStore`. |
| `maskField` | Signal Helper | Injection-context function returning a reactive `Signal<FieldAccessResult>`. |
| `FieldDisplayState` | Type | `'full' \| 'masked' \| 'hidden'`. |
| `BuiltInMaskStrategy` | Type | `'full' \| 'email' \| 'last4'`. |
| `MaskStrategy<TValue>` | Type | `BuiltInMaskStrategy \| ((value: TValue) => string)`. |
| `FieldPermissionRequirement` | Type | `PermissionCheck \| PermissionToken \| readonly PermissionToken[]`. |
| `HeldPermissionsInput` | Type | `ReadonlySet<PermissionToken> \| readonly PermissionToken[]`. |
| `FieldAccessRule<TContext, TValue>` | Interface | Declarative field display and masking rule. |
| `FieldAccessResult` | Interface | Immutable outcome `{ readonly state: FieldDisplayState; readonly displayValue: string }`. |

---

## 3. `FieldAccessRule` Structure & Permission Semantics

```typescript
export interface FieldAccessRule<TContext = unknown, TValue = unknown> {
  readonly full?: FieldPermissionRequirement;
  readonly masked?: FieldPermissionRequirement;
  readonly strategy?: MaskStrategy<TValue>;
  readonly maskChar?: string;
  readonly when?: (context?: TContext) => boolean;
}
```

### Permission Requirement Forms

Both `full` and `masked` accept `FieldPermissionRequirement`:

- **Single token:** `'pii:full'` (evaluated as `{ permissions: 'pii:full', strategy: 'all' }`)
- **Token array:** `['pii:full', 'audit:read']` (evaluated with `'all'` strategy)
- **Full `PermissionCheck`:** `{ permissions: ['pii:masked', 'support:view'], strategy: 'any' }`

Every permission check is delegated directly to `evaluatePermissionCheck` from `accesslens`.

### Evaluation Order

`evaluateFieldAccess(heldPermissions, value, rule, context?)` evaluates in strict fail-closed order:

1. Validate `rule` is a non-null plain object and at least one of `full` or `masked` is defined.
2. Format `value` (rejecting unsupported types).
3. If `when` is provided, verify it is a function and `when(context) === true` (strictly `true`, catching any thrown error).
4. If `full` is defined and granted by `evaluatePermissionCheck`, return `{ state: 'full', displayValue: formatted }`.
5. If `masked` is defined and granted by `evaluatePermissionCheck`, apply `strategy` (defaulting to `'full'`) and return `{ state: 'masked', displayValue }`.
6. Otherwise return `{ state: 'hidden', displayValue: '' }`.

---

## 4. Full, Masked, and Hidden States

`evaluateFieldAccess` and `maskField` return a frozen `FieldAccessResult`:

| `state` | Meaning | `displayValue` |
| :--- | :--- | :--- |
| `'full'` | `full` permission requirement is granted (and `when` passes if present). | Plain-text formatted original value. |
| `'masked'` | `full` is omitted or denied, and `masked` permission requirement is granted. | Plain-text transformed string from `strategy`. |
| `'hidden'` | Neither `full` nor `masked` is granted, `when` did not return `true`, or validation/strategy failed. | Empty string `''`. |

`AccessMaskPipe` returns `result.displayValue` directly, so hidden fields render as `''`.

---

## 5. Built-in Strategies (`full`, `email`, `last4`)

When `full` is denied (or omitted) and `masked` is granted, `strategy` determines the transformation (defaults to `'full'`):

- **`'full'` (default):** Replaces every Unicode code point in the formatted text with `maskChar` (default `'•'`). Empty input returns `''`.
  - Example: `'95000'` → `'•••••'`
- **`'email'`:** Looks up the last `@`.
  - If `@` is missing, at index `0`, or at the end, masks every code point (`'invalid'` → `'•••••••'`).
  - If the local part has `<= 1` code point, masks the local part and keeps `@domain` (`'a@example.com'` → `'•@example.com'`).
  - Otherwise keeps the first code point of the local part, masks the rest of the local part, and keeps `@domain` (`'alex@example.com'` → `'a•••@example.com'`).
- **`'last4'`:** Preserves only the last 4 Unicode code points when length is greater than 4.
  - If length is `<= 4` code points, masks all code points so short values are never revealed (`'1234'` → `'••••'`).
  - If length is `> 4`, masks all preceding code points (`'5550192834'` → `'••••••2834'`).

### `maskChar` Option

`maskChar` defaults to `'•'`. If `maskChar` is a single Unicode code point non-whitespace string (such as `'*'` or `'#'`), that character is used; multi-character strings, empty strings, or whitespace fall back to `'•'`.

---

## 6. Custom Masking Strategies & Failure Behavior

Pass a function `(value: TValue) => string` to `strategy` for domain-specific formatting:

```typescript
import { type FieldAccessRule } from 'accesslens/masking';

const salaryBandRule: FieldAccessRule<unknown, number> = {
  full: 'payroll:full',
  masked: 'payroll:masked',
  strategy: (salary) => {
    if (salary >= 100_000) {
      return '$100k+';
    }
    return '<$100k';
  },
};
```

### Failure Behavior

Custom strategies are strictly fail-closed:
- If the custom function throws an error, `evaluateFieldAccess` catches it and returns `{ state: 'hidden', displayValue: '' }`.
- If the custom function returns any non-`string` value, `evaluateFieldAccess` returns `{ state: 'hidden', displayValue: '' }`.
- Evaluation never falls back to the unmasked original value and never logs raw field values.

---

## 7. Conditional Eligibility with `when(context)`

Use `when` to restrict field display based on record or view context (evaluated before `full` and `masked` permission checks):

```typescript
import { type FieldAccessRule } from 'accesslens/masking';

interface EmployeeContext {
  readonly isActive: boolean;
  readonly region: string;
}

const phoneRule: FieldAccessRule<EmployeeContext, string> = {
  full: 'pii:full',
  masked: 'pii:masked',
  strategy: 'last4',
  when: (ctx) => ctx?.isActive === true && ctx.region === 'US',
};
```

- `when(context)` must return strictly `true` (`=== true`).
- Returning `false`, any non-boolean value, throwing an exception, or providing a non-function `when` value fails closed to `{ state: 'hidden', displayValue: '' }`.

---

## 8. `AccessMaskPipe` Usage

`AccessMaskPipe` is a standalone pipe (`name: 'accessMask'`, `pure: false`) that injects `PermissionStore` and re-evaluates whenever `PermissionStore.permissions()` changes in both Zone-based and Zoneless Angular applications.

```typescript
import { Component, signal } from '@angular/core';
import { AccessMaskPipe, type FieldAccessRule } from 'accesslens/masking';

@Component({
  selector: 'app-employee-contact',
  standalone: true,
  imports: [AccessMaskPipe],
  template: `
    <p>Email: {{ email() | accessMask: emailRule }}</p>
    <p>Phone: {{ phone() | accessMask: phoneRule : { isActive: active() } }}</p>
  `,
})
export class EmployeeContactComponent {
  readonly email = signal('alex.morgan@example.com');
  readonly phone = signal('5550192834');
  readonly active = signal(true);

  readonly emailRule: FieldAccessRule<unknown, string> = {
    full: 'pii:full',
    masked: 'pii:masked',
    strategy: 'email',
  };

  readonly phoneRule: FieldAccessRule<{ isActive: boolean }, string> = {
    full: 'pii:full',
    masked: 'pii:masked',
    strategy: 'last4',
    when: (ctx) => ctx?.isActive === true,
  };
}
```

> [!NOTE]
> **Performance Guidance (`AccessMaskPipe` vs `maskField`):** Because `AccessMaskPipe` is `pure: false` to preserve Zone-based and Zoneless reactivity on `PermissionStore.permissions()` updates, each pipe binding re-evaluates `evaluateFieldAccess` on every Angular change-detection pass. Use `AccessMaskPipe` for compact cards, forms, and small lists; for large data tables or frequently updated views, prefer `maskField()` (`computed()` Signal) so evaluation is memoized and only runs when permissions, roles, value, or context signals change.

> [!WARNING]
> Bind only the plain-text pipe output in element content. Never bind unmasked source values into `[title]`, `aria-label`, `data-*` attributes, or fallback templates.

---

## 9. `maskField` Signal Helper

`maskField` creates a read-only `Signal<FieldAccessResult>` inside an Angular injection context (such as a component field initializer). It accepts static values or reactive getters / `Signal`s for both `value` and `context`, requiring no manual subscription cleanup.

```typescript
import { Component, computed, signal } from '@angular/core';
import { maskField, type FieldAccessRule } from 'accesslens/masking';

@Component({
  selector: 'app-salary-badge',
  standalone: true,
  template: `
    @if (salaryAccess().state !== 'hidden') {
      <span class="salary-value">{{ salaryAccess().displayValue }}</span>
    } @else {
      <span class="salary-restricted">Restricted</span>
    }
  `,
})
export class SalaryBadgeComponent {
  readonly salary = signal(95000);
  readonly includeRestricted = signal(true);

  private readonly salaryRule: FieldAccessRule<{ eligible: boolean }, number> = {
    full: 'payroll:full',
    masked: 'payroll:masked',
    strategy: 'full',
    when: (ctx) => ctx?.eligible === true,
  };

  protected readonly salaryAccess = maskField(
    this.salary,
    this.salaryRule,
    () => ({ eligible: this.includeRestricted() })
  );

  protected readonly isMasked = computed(() => this.salaryAccess().state === 'masked');
}
```

---

## 10. Runtime Permission Grants & Revocations

Both `AccessMaskPipe` and `maskField` read `PermissionStore.permissions()`, so runtime updates via `AccessLensService` or `PermissionStore` take effect immediately:

```typescript
import { inject } from '@angular/core';
import { AccessLensService } from 'accesslens';

export class SessionController {
  private readonly accessLens = inject(AccessLensService);

  grantMaskedAccess(): void {
    this.accessLens.grant('pii:masked');
  }

  promoteToFullAccess(): void {
    this.accessLens.grant('pii:full');
  }

  revokeFullAccess(): void {
    this.accessLens.revoke('pii:full');
  }

  logout(): void {
    // Clears held permissions and active roles; all masked/full fields return to 'hidden' ('')
    this.accessLens.clear();
  }
}
```

---

## 11. Role-Derived Permissions

Field rules always reference **permission tokens**, never role names. When `provideAccessLens({ roleMap })` is configured, granting or switching roles resolves permissions into `PermissionStore`, updating `AccessMaskPipe` and `maskField` automatically:

```typescript
import { ApplicationConfig } from '@angular/core';
import { provideAccessLens } from 'accesslens';

export const appConfig: ApplicationConfig = {
  providers: [
    provideAccessLens({
      roleMap: {
        Auditor: ['pii:full', 'audit:read'],
        Support: ['pii:masked'],
      },
    }),
  ],
};
```

```typescript
// Updating active roles at runtime updates all AccessMaskPipe & maskField bindings
accessLens.setRoles(['Support']);   // -> 'masked'
accessLens.grantRole('Auditor');    // -> 'full'
accessLens.revokeRole('Auditor');   // -> falls back to 'masked' from Support
accessLens.clearRoles();            // -> 'hidden' (unless direct permissions remain)
```

---

## 12. Using `any` and `all` Strategies

Use `PermissionCheck` objects in `full` or `masked` when a field requires multiple permissions:

```typescript
import { type FieldAccessRule } from 'accesslens/masking';

export const EMPLOYEE_EMAIL_RULE: FieldAccessRule<unknown, string> = {
  // Requires BOTH permissions to reveal full email
  full: {
    permissions: ['employees:edit', 'users:manage'],
    strategy: 'all',
  },
  // Requires ANY ONE of these permissions to show masked email
  masked: {
    permissions: ['employees:view', 'reports:view'],
    strategy: 'any',
  },
  strategy: 'email',
};
```

---

## 13. Empty, Invalid, and Unsupported Input Behavior

`evaluateFieldAccess` fails closed on invalid or unsupported inputs:

| Input Condition | Result |
| :--- | :--- |
| `value` is `null` or `undefined` | Formatted as `''`; when `'full'` or `'masked'` is granted, `displayValue` is `''`. |
| `value` is `''` (empty string) | `displayValue` is `''`. |
| `value` is a finite `number` or `boolean` | Converted to `String(value)` before masking/display. |
| `value` is a valid `Date` | Converted via `value.toISOString()` before masking/display. |
| `value` is `NaN`, `Infinity`, `-Infinity`, invalid `Date`, plain object, array, function, or symbol | Fails closed: `{ state: 'hidden', displayValue: '' }` (never `[object Object]`). |
| `rule` is `null`, `undefined`, primitive, or array | Fails closed: `{ state: 'hidden', displayValue: '' }`. |
| `rule` omits both `full` and `masked` | Fails closed: `{ state: 'hidden', displayValue: '' }`. |
| `strategy` is an unknown string or non-function | Fails closed: `{ state: 'hidden', displayValue: '' }`. |
| `heldPermissions` contains invalid/blank tokens | Invalid tokens are ignored; valid tokens are trimmed and matched. |

---

## 14. Testing Examples

### Pure Evaluator Unit Test

```typescript
import { describe, expect, it } from 'vitest';
import { evaluateFieldAccess, type FieldAccessRule } from 'accesslens/masking';

describe('evaluateFieldAccess', () => {
  const emailRule: FieldAccessRule<unknown, string> = {
    full: 'pii:full',
    masked: 'pii:masked',
    strategy: 'email',
  };

  it('reveals, masks, and hides based on held permissions', () => {
    expect(evaluateFieldAccess(['pii:full'], 'alex@example.com', emailRule)).toEqual({
      state: 'full',
      displayValue: 'alex@example.com',
    });

    expect(evaluateFieldAccess(['pii:masked'], 'alex@example.com', emailRule)).toEqual({
      state: 'masked',
      displayValue: 'a•••@example.com',
    });

    expect(evaluateFieldAccess([], 'alex@example.com', emailRule)).toEqual({
      state: 'hidden',
      displayValue: '',
    });
  });
});
```

### Angular `TestBed` Test with `provideAccessLensTesting` and `createAccessLensTestHarness`

```typescript
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { createAccessLensTestHarness, provideAccessLensTesting } from 'accesslens';
import { maskField, type FieldAccessRule } from 'accesslens/masking';

describe('maskField with AccessLensTestHarness', () => {
  it('updates reactively across grants, roles, and clear()', () => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideAccessLensTesting(['pii:masked'], {
          roleMap: {
            Auditor: ['pii:full'],
          },
        }),
      ],
    });

    const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
    const phone = signal('5550192834');
    const rule: FieldAccessRule<unknown, string> = {
      full: 'pii:full',
      masked: 'pii:masked',
      strategy: 'last4',
    };

    const maskedPhone = TestBed.runInInjectionContext(() => maskField(phone, rule));

    expect(maskedPhone()).toEqual({ state: 'masked', displayValue: '••••••2834' });

    harness.grantRole('Auditor');
    expect(maskedPhone()).toEqual({ state: 'full', displayValue: '5550192834' });

    harness.clear();
    expect(maskedPhone()).toEqual({ state: 'hidden', displayValue: '' });
  });
});
```

---

## 15. Security Limitations & Backend Responsibilities

- **Presentation-only:** `accesslens/masking` formats and withholds values in the Angular UI. It does not encrypt, strip, or protect values already present in JavaScript memory or HTTP payloads.
- **Mandatory server-side redaction:** Sensitive fields (such as unmasked emails, phone numbers, tax IDs, or salaries) must be filtered or pre-masked on the backend server before serialization when the authenticated caller lacks reveal authorization.
- **Safe template binding:** Render only `AccessMaskPipe` or `maskField().displayValue` plain text. Avoid copying raw values into `[title]`, `aria-*`, `data-*`, diagnostics, or console logs.

---

## 16. Demo Reference

See the **Sensitive Employee Data Display (`accessMask`)** table in [`projects/accesslens-demo`](../../projects/accesslens-demo/README.md) (`/employees` route, implemented in `projects/accesslens-demo/src/app/screens/employees/employees.component.ts`), which demonstrates:

- `email` masking with `any` / `all` permission rules
- `last4` phone masking with `full` vs `masked` vs `hidden`
- `full` masking on salary values
- Live switching between `CONFIGURATION_A`, `CONFIGURATION_B`, roles, and direct permission grants/revocations
