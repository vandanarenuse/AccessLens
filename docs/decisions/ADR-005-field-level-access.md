# ADR-005: Field-Level Access & Permission-Based Display Masking

**Status:** Proposed (Target: `v0.5.x`)  
**Date:** December 9, 2026

---

## 1. Context

Enterprise Angular applications frequently display partial/masked customer data (emails, phone numbers, account numbers) based on user permissions. Ecosystem research (Dec 2026) shows:
- `ngx-mask` (`2.66M`/mo) handles `<input>` formatting, not permission-driven display visibility.
- `maskdata` (`655k`/mo) handles Node/JS JSON redaction with `lodash`, not Angular Signals.
- `@casl/ability` provides `permittedFieldsOf` (allowed field names) without Angular masking primitives.

---

## 2. Decision

Include a lightweight, opt-in **permission-based field display masking** module (`full` | `masked` | `hidden`) in AccessLens `v0.5.x`, built strictly on top of the central evaluator with zero external dependencies.

---

## 3. Guardrails

- **No `<input>` formatting:** Do not compete with `ngx-mask`.
- **Fail-closed default:** Missing or invalid field policy rules resolve to `'hidden'`.
- **Backend Redaction Notice:** Documentation and API JSDoc must explicitly state that frontend masking does not protect raw API payloads.
