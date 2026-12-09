# AccessLens: Field-Level Authorization & Display Masking Test Plan (Target: v0.5.x)

**Status:** Not Started (Planned for `v0.5.x`)

---

## 1. Unit Test Cases (Pure Evaluator & Masking Formatters)

| Case ID | Scenario | Expected Result |
| :--- | :--- | :--- |
| **FM-01** | `full` permission held | Returns `{ state: 'full', displayValue: raw }` |
| **FM-02** | Only `masked` permission held (email) | Returns `{ state: 'masked', displayValue: 'a***@corp.com' }` |
| **FM-03** | Only `masked` permission held (last4 phone/account) | Preserves only last 4 characters |
| **FM-04** | Neither `full` nor `masked` permission held | Fail-closed `{ state: 'hidden', displayValue: '' }` |
| **FM-05** | Null/undefined/invalid policy or empty input | Fail-closed `'hidden'`, no runtime exception |
| **FM-06** | Custom masker throws error | Safe fallback to `'hidden'` (fail-closed) |

---

## 2. Angular Integration Test Cases

- **FM-INT-01:** `accessMask` pipe updates reactively when `AccessLensService.grant()` / `revoke()` changes permissions at runtime.
- **FM-INT-02:** Table rows switch from `full` -> `masked` -> `hidden` across Admin, Manager, and Staff personas without page reload.
- **FM-INT-03:** Angular 20, 21, and 22 Partial-Ivy consumer build and Vitest verification.
