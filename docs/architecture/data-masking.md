# AccessLens: Field-Level Authorization & Display Masking Architecture (Planned: v0.5.x)

**Status:** Proposed / Planned for `v0.5.x` (Not Implemented in `0.2.0`)  
**Target Layer:** Pure Core Evaluator + Opt-In Standalone Angular Pipe / Helper

---

## 1. Purpose & Scope

Provides permission-controlled field display states (`full` | `masked` | `hidden`) without competing with `<input>` formatting (`ngx-mask`) or server-side redaction (`maskdata`).

| Field | Admin (`users:manage`, `pii:full`) | Manager (`pii:masked`) | Staff (no PII permission) |
| :--- | :--- | :--- | :--- |
| Customer Name | Full (`Alex Rivera`) | Full (`Alex Rivera`) | Full (`Alex Rivera`) |
| Email | Full (`alex@corp.com`) | Masked (`a***@corp.com`) | Masked (`a***@corp.com`) |
| Phone | Full (`+1-555-019-1234`) | Last 4 (`***-***-1234`) | Masked (`***-***-****`) |
| Account Number | Full (`1234-5678-9012`) | Last 4 (`****-****-9012`) | Hidden (`null` / omitted) |

---

## 2. Architectural Integration

1. **Single Evaluator Alignment:** Field access policies evaluate permissions exclusively through `evaluatePermissionCheck()` — never duplicating permission checks.
2. **Three-State Resolution:**
   - Check `fullPermission` -> if granted, return `{ state: 'full', displayValue: raw }`.
   - Else check `maskedPermission` -> if granted, apply built-in (`email`, `phone`, `last4`, `fullMask`) or custom masker -> return `{ state: 'masked', displayValue: masked }`.
   - Else -> fail-closed `{ state: 'hidden', displayValue: '' }`.
3. **Tree-Shakeable Angular Integration:** Exported as a standalone pipe (`accessMask`) and reactive service signal helper, keeping the core bundle minimal for apps that do not use masking.

---

## 3. Security Boundary

> [!CAUTION]
> Client-side field masking is strictly a **UX display control**. Sensitive values received by the browser exist in memory and network responses. Backend APIs MUST independently authorize and redact restricted fields before transmitting JSON payloads.
