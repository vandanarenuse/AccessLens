# AccessLens: Data Masking & Field-Level Access Specification (Phase 3 — Approved `v0.5.0` Design)

**Date:** December 9, 2026  
**Status:** Approved Architecture Specification (`ADR-007` Accepted; Implementation: Not Started)  
**Target Release:** `v0.5.0`  
**Baseline:** AccessLens `v0.4.0` (release-prepared, unpublished; `214` workspace tests; Angular 20, 21, and 22 verified)

---

## 1. Architecture Compatibility Review (`v0.4.0` Baseline)

Inspection of the `v0.4.0` source confirms full compatibility with the proposed masking layer:
- **`evaluatePermissionCheck(heldPermissions, checkConfig)`** (`permission-evaluator.ts`): Pure, fail-closed evaluator supporting `ReadonlySet<PermissionToken>` (`ImmutablePermissionSet`) and `'all'` / `'any'` strategies. Field-level access can delegate 100% of permission checks directly to `evaluatePermissionCheck` with zero duplicated authorization logic.
- **`PermissionStore`** (`permission-store.ts`): `permissions` is a `computed()` Signal combining `_directPermissions` and `roleMap`-resolved `_roles` into a `WeakMap`-backed `ImmutablePermissionSet`. Any `grant`, `revoke`, `set`, `setRoles`, `grantRole`, `revokeRole`, `clearRoles`, or `clear()` updates `permissions()` atomically.
- **`AccessLensService` & `ng-packagr`:** Exposes `snapshot()` (`this.store.permissions()`), enabling reactive Signal consumers and an APF-compatible secondary entry point (`accesslens/masking`).

---

## 2. Finalized Public API Design (`accesslens/masking`)

### A. Secondary Entry Point (`accesslens/masking`)
- **Structure:** `projects/accesslens/masking/ng-package.json` + `src/public-api.ts` (Angular Package Format secondary entry point).
- **Benefits:** Keeps the root `accesslens` bundle untouched for consumers who only use `*hasPermission` / `permissionGuard`; shares `PermissionStore` and `evaluatePermissionCheck` without circular dependencies; preserves `tslib`-only runtime dependencies and Angular 20/21/22 Partial-Ivy compatibility.

### B. Types & Pure Field Evaluator

```typescript
import { PermissionCheck, PermissionToken } from 'accesslens';

export type FieldDisplayState = 'full' | 'masked' | 'hidden';
export type BuiltInMaskStrategy = 'full' | 'email' | 'last4';
export type MaskStrategy<TValue = unknown> =
  | BuiltInMaskStrategy
  | ((value: TValue) => string);

export type FieldPermissionRequirement =
  | PermissionCheck
  | PermissionToken
  | readonly PermissionToken[];

export interface FieldAccessRule<TContext = unknown, TValue = unknown> {
  readonly full?: FieldPermissionRequirement;
  readonly masked?: FieldPermissionRequirement;
  readonly strategy?: MaskStrategy<TValue>;
  readonly maskChar?: string;
  readonly when?: (context?: TContext) => boolean;
}

export interface FieldAccessResult {
  readonly state: FieldDisplayState;
  readonly displayValue: string;
}

export type HeldPermissionsInput =
  | ReadonlySet<PermissionToken>
  | readonly PermissionToken[];

export function evaluateFieldAccess<TContext = unknown, TValue = unknown>(
  heldPermissions: HeldPermissionsInput,
  value: TValue,
  rule: FieldAccessRule<TContext, TValue> | null | undefined,
  context?: TContext
): FieldAccessResult;
```

- **TypeScript type safety:** `heldPermissions` is typed as `ReadonlySet<PermissionToken> | readonly PermissionToken[]` (avoiding `ReadonlySet<PermissionToken> | unknown`, which collapses to `unknown`), while internally delegating to `evaluatePermissionCheck(heldPermissions, check)`.
- **Unambiguous rule semantics:**
  1. `when(context)` determines display **eligibility** first (strict `=== true`; falsy or throw fails closed to `'hidden'`).
  2. `full` specifies the **reveal permission** required to display the unmasked original value.
  3. `masked` specifies the **masking permission** required when `full` is denied/omitted, and `strategy` (default `'full'`) defines the **masking transformation** applied. If neither `full` nor `masked` is granted, result fails closed to `{ state: 'hidden', displayValue: '' }`.
- **No duplicate role system:** Field rules reference permissions only; roles resolve to permissions via `v0.4.0`'s `provideAccessLens({ roleMap })`.
- **Invalid/missing rules:** `null`, `undefined`, non-object rules, or missing both `full` and `masked` fail closed to `Object.freeze({ state: 'hidden', displayValue: '' })`.

### C. Reactive Signal & Pipe Analysis (Experimentally Verified on Angular 21)

An isolated Angular `21.2.27` proof-of-concept using `provideZonelessChangeDetection()` (`pipe-poc.spec.ts`, `1/1` passed in `7.06s`) verified the following runtime behavior (Angular 20 and Angular 22 runtime pipe/masking verification remains pending implementation):
1. **`pure: true` Pipe Limitation:** When `PermissionStore` Signal state changed while pipe arguments (`email`, `'pii:full'`) remained unchanged, Angular's `ɵɵpipeBind*` skipped re-running `transform()` and the `pure: true` pipe rendered a **stale** masked value.
2. **`pure: false` Pipe in Zoneless Angular:** Reading `PermissionStore.permissions()` inside `AccessMaskPipe.transform()` (`pure: false`) registered the template's `LView` as a Signal consumer, so updating the Signal dirtied the view and updated the rendered DOM reactively in **zoneless** Angular without manual `markForCheck()`.
3. **No `computed()` Inside `transform()`:** `AccessMaskPipe` calls `evaluateFieldAccess(this.store.permissions(), value, rule, context)` directly inside `transform()`, avoiding repeated Signal allocations and memory leaks.
4. **Signal Helper (`maskField`):** For TypeScript/computed bindings or high-frequency multi-field tables, provide a lightweight factory `createFieldMaskSignal(value, rule, context?)` (called once in an injection context, returning a `Signal<FieldAccessResult>` backed by `computed()` with zero manual subscriptions to clean up).

```typescript
// Template pipe usage (Zone & Zoneless)
// {{ employee.email | accessMask: emailRule : employee }}

// Signal helper usage (Injection context)
readonly maskedEmail = maskField(() => this.employee().email, emailRule, () => this.employee());
```

### D. Hidden State Semantics (`v0.5.0` Standard)
- `'full'`: original formatted primitive value (or `''` for `null`/`undefined`).
- `'masked'`: masked string produced by the selected strategy.
- `'hidden'`: always `''` (empty string) in `v0.5.0` MVP — avoids configurable-placeholder ambiguity and accidental ARIA/tooltip clutter.

---

## 3. Exact Masking Semantics & Edge Cases

| Input / Condition | Behavior | Rationale |
| :--- | :--- | :--- |
| `null`, `undefined`, `''` | `''` (`state: 'hidden'` if denied, or `''` if `full`/`masked`) | Never render literal `"null"` or `"undefined"`. |
| `number`, `boolean` | `String(value)` before masking (`'••••••••'` / `'••••••1234'`) | Deterministic primitive display. |
| Valid `Date` | `value.toISOString()` before masking | Deterministic, locale-independent; invalid `Date` (`isNaN(value.getTime())`) fails closed to `'hidden'`. |
| Unsupported objects (`{}`, `[]`, `fn`, `symbol`, `NaN`) | Fail closed to `{ state: 'hidden', displayValue: '' }` | Never coerce arbitrary objects to `"[object Object]"`. |
| Unicode / multi-byte strings | Split via `Array.from(text)` (code points) | Prevents splitting UTF-16 surrogate pairs. |
| `last4` on strings `<= 4` code points | Full mask (`••••`) | Prevents exposing short secrets verbatim. |
| `email` strategy | Splits on last `@`; if `local.length > 1`, keeps first code point + masks remaining local chars + `@domain`; if `local.length <= 1` or no `@`, falls back to full mask | Handles unusual valid local parts (`"a@b.co"`, `"user+tag@sub.example.com"`) safely without leaking short addresses. |
| Custom formatter throws or returns non-string | Caught in `try/catch`; fails closed to `{ state: 'hidden', displayValue: '' }` | Prevents unhandled UI crashes or non-string leaks. |
| `when(context)` throws or returns non-`true` | Caught in `try/catch`; strict `=== true` check; fails closed to `'hidden'` | Safe conditional evaluation without mutating `context`. |
| `maskChar` invalid (empty, multi-char, whitespace) | Defaults to `'•'` | Predictable rendering. |

All `displayValue` outputs are **plain strings** for Angular text interpolation (never `SafeHtml`), and input objects/arrays are never mutated.

---

## 4. Security & Privacy Review

> [!CAUTION]
> **Mandatory Security Boundary:** Frontend data masking is strictly a **UX presentation control**, never a security boundary. Any unredacted value delivered to the browser resides in JS memory and DevTools Network payloads. Backend APIs MUST independently authorize and redact restricted fields before transmission.

- **No memory/DOM attribute leakage:** Diagnostics (`AccessDeniedDiagnosticEvent`), console warnings, and thrown errors must never include raw field values, `context` objects, or permission tokens. Documentation must explicitly warn consumers to bind `displayValue` (never raw values) in `[title]`, `[attr.aria-label]`, and `data-*` attributes.
- **Hidden values in DOM:** When `state === 'hidden'`, `displayValue` is `''`; consumers wanting the entire wrapper element omitted should pair with `*hasPermission` (or future `*accessMask` directive).
- **SSR & hydration:** Pure synchronous evaluation ensures deterministic server/client rendering when permissions are seeded before render; post-bootstrap permission hydration updates Signals cleanly.

---

## 5. `v0.5.0` MVP Scope & Effort Estimate

- **Required (MVP):**
  1. Secondary entry point `accesslens/masking` (`ng-package.json` + barrel): **~1–2h**
  2. Pure `evaluateFieldAccess` + `full` / `email` / `last4` / custom maskers + `when` predicate + input validation: **~3–4h**
  3. Reactive `AccessMaskPipe` (`pure: false`) + `maskField` Signal helper: **~2–3h**
  4. Library unit/integration tests + demo table integration + docs/Angular 20/21/22 verification: **~4–5h**
- **Optional (Post-MVP `v0.5.x`):** Structural `*accessMask` directive, global `provideAccessLens` default `maskChar`/named strategy registry.
- **Explicitly Excluded:** `<input>` formatting (`ngx-mask`), payload/log scrubbing (`maskdata`), encryption, authentication, backend filtering.

---

## 6. Acceptance Criteria & Test Design

- **Library tests (`projects/accesslens/masking/src/lib/*.spec.ts`):**
  - `evaluateFieldAccess`: `full`, `masked`, `hidden` states; `'all'` and `'any'` `PermissionCheck`; invalid/empty/null rules; `when()` true/false/throws; `null`/`undefined`/numbers/`Date`/booleans/unsupported objects/Unicode/`<=4` `last4`/unusual emails; throwing or invalid-return custom maskers; frozen `FieldAccessResult`; zero input mutation.
  - Reactive integration: runtime `grant`, `revoke`, `setRoles`, `grantRole`, `revokeRole`, `clear()` updating `AccessMaskPipe` and `maskField` in both Zone and `provideZonelessChangeDetection()` without input argument changes; multiple fields sharing one `PermissionStore`; regression pass across all existing `214` workspace tests.
- **Demo tests (`projects/accesslens-demo`):** Multi-field employee/customer table rendering Name (`full`), Email (`masked`), Account/Phone (`last4` or `hidden`) across Admin, Manager, Staff, and Guest roles.
- **Cross-version verification:** Re-run `accesslens-0.5.0.tgz` build + consumer tests (including `accesslens/masking` import) across Angular 20, 21, and 22.

*(Research limitation note: Live `npm view` polling on Dec 9 afternoon returned `E403 Forbidden` from the local proxy, so npm metadata relies on the Dec 9 morning audit while official docs were verified via web search and Angular 21 zoneless pipe behavior was verified experimentally.)*
