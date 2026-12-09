# ADR-007: Permission-Controlled Data Masking (`v0.5.0`)

**Status:** ACCEPTED  
**Date:** December 9, 2026  
**Authors:** AccessLens Architecture & Research (Phases 1–3)

---

## 1. Context

AccessLens `v0.4.0` (release-prepared, unpublished) provides Signals-native permission evaluation (`evaluatePermissionCheck`), runtime role resolution (`roleMap`, `setRoles`, `grantRole`, `revokeRole`), UI structural visibility (`*hasPermission`), and route protection (`permissionGuard`). Enterprise consumers also need permission-driven field display states (`full` | `masked` | `hidden`) without pulling in heavy rule engines (`@casl/ability` + `@ucast/mongo2js`), Node/lodash payload scrubbers (`maskdata`), or `<input>` formatters (`ngx-mask`).

---

## 2. Accepted Decisions

1. **Secondary Entry Point:** Export data masking from `accesslens/masking` (Angular Package Format secondary entry point) to keep the root `accesslens` bundle minimal.
2. **Reactive Surface:** Include both `AccessMaskPipe` (`accessMask`, `pure: false`) and the `maskField` Signal helper in `v0.5.0`.
3. **Predictable `'hidden'` Output:** `hidden` always returns an empty string (`''`).
4. **Single Evaluator Reuse:** Delegate 100% of permission checks to `evaluatePermissionCheck` (never duplicate evaluation logic).
5. **Permission-Based Field Rules:** Rules specify permissions only, not direct role names (roles resolve into permissions via `v0.4.0` `roleMap`).
6. **Masking Strategies:** Support `full`, `email`, `last4`, and consumer-supplied custom masking functions.
7. **Eligibility Conditions:** Support explicitly typed `when(context)` predicates.
8. **Fail-Closed Posture:** Fail closed to `{ state: 'hidden', displayValue: '' }` on invalid/missing rules, denied permissions, `when()` false/exceptions, unsupported types, and custom masker exceptions/invalid returns.
9. **Immutability & Plain Text:** Never mutate input values or nested objects; return plain text only (never `SafeHtml`).
10. **Security Boundary:** Backend authorization and API response filtering remain mandatory; frontend masking is strictly a UX presentation control.
11. **Release Boundary:** Keep `v0.4.0` release-prepared and unpublished while `v0.5.0` design/implementation proceeds separately.

---

## 3. API Type Refinement & Unambiguous Semantics

- **TypeScript Input Correction:** In TypeScript, `ReadonlySet<PermissionToken> | unknown` collapses to `unknown`, erasing static type checking. `evaluateFieldAccess` MUST type `heldPermissions` as `ReadonlySet<PermissionToken> | readonly PermissionToken[]` (preserving strong caller typing for `ImmutablePermissionSet`, `Set`, and arrays while internally passing through `evaluatePermissionCheck`, which remains defensive at runtime).
- **Three Distinct Rule Concepts:**
  1. **Eligibility Condition (`when`):** Determines whether the field is eligible to be displayed at all. Evaluated first; if provided and `when(context) !== true` (or throws), result is immediately `'hidden'` (`''`) regardless of held permissions.
  2. **Reveal Permission (`full`):** Permission requirement (`PermissionCheck | PermissionToken | readonly PermissionToken[]`) that grants unmasked display (`state: 'full'`).
  3. **Masking Permission & Strategy (`masked` + `strategy`):** Evaluated when `full` is denied or omitted. If `masked` is granted, `strategy` (default `'full'`) transforms the value into `state: 'masked'`; if `masked` is denied or omitted, result fails closed to `state: 'hidden'` (`''`).

---

## 4. Alternatives Considered & Rationale

- **`accesslens/masking` vs. root `accesslens` barrel:** Secondary entry point avoids adding masking code to consumers that only use `*hasPermission` and `permissionGuard`.
- **`pure: false` `AccessMaskPipe` + `maskField` vs. `pure: true` pipe:** Verified via isolated Angular `21.2.27` PoC (`pipe-poc.spec.ts` with `provideZonelessChangeDetection()`, `1/1` passed in `7.06s`): a `pure: true` pipe remains stale when `PermissionStore` Signals change without input argument changes, whereas `pure: false` reading `PermissionStore.permissions()` updates reactively in zoneless Angular without creating `computed()` Signals inside `transform()`. `maskField` provides a `computed()` Signal option for TypeScript/multi-field views.
- **Verification Boundary:** Signal/pipe zoneless reactivity is **experimentally verified on Angular `21.2.27`**; Angular 20 and Angular 22 runtime verification of `accesslens/masking` remains pending implementation and cross-version testing.

---

## 5. Security Limitations

- Client-side masking does **not** remove raw values from JS heap memory, browser DevTools, or network responses.
- Diagnostics, logs, and errors must never emit raw field values, `context` objects, or permission tokens.
- Consumers must bind `displayValue` (never raw values) in tooltips (`[title]`), `[attr.aria-label]`, and `data-*` attributes.
