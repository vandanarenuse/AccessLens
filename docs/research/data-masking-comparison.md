# AccessLens: Data Masking & Field-Level Authorization Comparison

**Date of Review:** December 9, 2026  
**Status:** Verified Research (Phase 1 — `v0.5.0` Planning)

---

## 1. Problem Classification (Critical Distinction)

Before evaluating npm packages, five distinct problem domains must be separated:

| Domain | Description | Example | Belongs in AccessLens? |
| :--- | :--- | :--- | :--- |
| **1. UI Input Formatting** | Formatting user keystrokes inside `<input>` elements (SSN, phone, currency) | `ngx-mask` | **No** (do not compete with `ngx-mask`) |
| **2. Generic Payload / Log Masking** | Redacting JSON objects or log strings in Node.js/JS pipelines | `maskdata` | **No** (server/logging concern) |
| **3. Field-Level Authorization** | Determining whether a user/role may see a field in `full`, `masked`, or `hidden` state | `accesslens` policy | **Yes** (`v0.5.0` candidate, opt-in) |
| **4. Permission-Controlled Display Masking** | Rendering a field's display value reactively (`••••••1234`, `v•••••@example.com`, or hidden) based on held permissions | `accesslens` pipe / helper | **Yes** (`v0.5.0` candidate, opt-in) |
| **5. Backend Data Redaction** | Stripping/masking unauthorized fields in API responses before transmission | Server middleware / DTOs | **No** (mandatory backend responsibility) |

---

## 2. Live Ecosystem & Documentation Comparison

*(Note: npm version, unpacked size, and download counts below were recorded during the December 9, 2026 npm/GitHub audit in this workspace; a subsequent `npm view` check later on Dec 9, 2026 returned `E403` from the local network proxy, so live registry re-polling is marked accordingly while official documentation capabilities were verified via web search on Dec 9, 2026.)*

| Solution | Repo / Docs | Version & License | Angular Compat & Deps | Field-Level Auth & Conditions | Full / Partial / Custom Masking | Reactivity & Angular Integration | Suitability for AccessLens |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`@casl/angular` + `@casl/ability`** | `stalniy/casl` / [casl.js.org](https://casl.js.org/) | `10.2.1` / `7.1.4` *(Dec 9 audit)*; **MIT** *(Verified Fact)* | Angular `16–22`; requires `@casl/ability`, `rxjs`, `@ucast/mongo2js` *(Verified Fact)* | **Yes:** `can(action, subject, fields, conditions)` + `permittedFieldsOf` from `@casl/ability/extra` *(Verified Fact)* | **No** built-in string/display masking (`permittedFieldsOf` returns field names only) *(Verified Fact)* | Signals (`AbilityServiceSignal`) + `able` pipe in `@casl/angular` v9+ *(Verified Fact)* | High inspiration for field rules, but heavy AST/`@ucast/mongo2js` dependency; no built-in masking |
| **`ngx-permissions`** | [AlexKhymenko/ngx-permissions](https://github.com/AlexKhymenko/ngx-permissions) | `19.0.0` *(Dec 9 audit)*; **MIT** *(Verified Fact)* | Angular `17–19` (legacy `forRoot`/`importProvidersFrom`); `tslib` *(Verified Fact)* | **No** dedicated field-level policy API; requires manual `*ngxPermissionsOnly` / `else` templates *(Verified Fact)* | **No** built-in masking formatters *(Verified Fact)* | RxJS `BehaviorSubject`, `*ngxPermissionsOnly`/`Except` directives *(Verified Fact)* | Not suitable for field masking; lags Angular 20–22 & Signals |
| **`ngx-security`** | [mselerin/ngx-security](https://github.com/mselerin/ngx-security) | `3.3.0` *(Dec 9 audit)*; **MIT** *(Verified Fact)* | Stalled prior to Angular 18/19 *(Verified Fact)* | **No** field-level access or masking *(Verified Fact)* | **No** *(Verified Fact)* | Legacy directives (`*secuHasPermissions`, `*secuHasRoles`) *(Verified Fact)* | Unsuitable (inactive, no Signals, no masking) |
| **`ngx-mask`** | [NepipenkoIgor/ngx-mask](https://github.com/NepipenkoIgor/ngx-mask) | `22.3.2` *(Dec 9 audit)*; **MIT** *(Verified Fact)* | Angular `^22.0.0` (matches major Angular releases); `@angular/core`, `@angular/forms`, `@angular/common` *(Verified Fact)* | **No** authorization or permission awareness *(Verified Fact)* | Input/display pattern formatting (`000-00-0000`), not permission-driven redaction *(Verified Fact)* | Standalone `NgxMaskDirective`, `NgxMaskPipe`, `provideEnvironmentNgxMask` *(Verified Fact)* | Complementary for `<input>` formatting; **do not** duplicate or treat as authorization |
| **`maskdata`** | [Sumukha1496/maskdata](https://github.com/Sumukha1496/maskdata) | `1.3.6` *(Dec 9 audit)*; **MIT** *(Verified Fact)* | Framework-agnostic Node/JS; depends on `lodash` *(Verified Fact)* | **No** authorization/permissions *(Verified Fact)* | Yes (`maskEmail2`, `maskPhone`, `maskJSON2`, `maskCard`, custom `maskWith`) *(Verified Fact)* | None (imperative Node/JS utility, no Angular Signals/pipes) *(Verified Fact)* | **Do not** depend on `maskdata`/`lodash` (violates zero-bloat rule) |
| **`accesscontrol`** | [onury/accesscontrol](https://github.com/onury/accesscontrol) | `3.1.3` *(Dec 9 audit)*; **MIT** *(Verified Fact)* | Framework-agnostic; `dtrexp`, `notation` *(Verified Fact)* | Yes: glob attribute filtering (`['*', '!password']`) & `own`/`any` possession *(Verified Fact)* | **No** partial string masking (`••••••1234`) *(Verified Fact)* | None (no Angular bindings or Signals) *(Verified Fact)* | Useful reference for attribute allow/deny; no Angular integration |

---

## 3. Strategic Findings & Opportunities

1. **Clear Separation from Input Formatting:** `ngx-mask` (`2.66M`/mo) owns `<input>` keystroke formatting and validation; it is **not** an authorization library. AccessLens must strictly focus on **permission-controlled display visibility** (`full` | `masked` | `hidden`).
2. **Ecosystem Gap (Confirmed):** Existing Angular permission libraries (`ngx-permissions`, `ngx-security`) lack built-in partial/full display masking, `@casl/ability` provides `permittedFieldsOf` (field names + conditions) without display masking formatters, and JS masking libraries (`maskdata`) lack Angular Signals and authorization integration.
3. **Zero-Dependency Constraint Preserved:** Implementing pure TypeScript masking helpers + a tree-shakeable Angular pipe/signal helper on top of `evaluatePermissionCheck()` keeps runtime dependencies limited to `tslib`.
4. **Mandatory Security Invariant:** Client-side field masking is strictly a **UX display control**; sensitive payloads must still be filtered and authorized by backend APIs.

---

## 4. Sources

- Live npm/GitHub ecosystem audit (`library-comparison.md` & `data-masking-comparison.md` baseline, Dec 9, 2026).
- CASL official documentation (`casl.js.org`, `permittedFieldsOf` in `@casl/ability/extra`), accessed Dec 9, 2026.
- `ngx-mask` official GitHub (`github.com/NepipenkoIgor/ngx-mask`), accessed Dec 9, 2026.
- `ngx-permissions` official GitHub (`github.com/AlexKhymenko/ngx-permissions`), accessed Dec 9, 2026.
- `ngx-security` official GitHub (`github.com/mselerin/ngx-security`), accessed Dec 9, 2026.
- `maskdata` official GitHub (`github.com/Sumukha1496/maskdata`), accessed Dec 9, 2026.
- `accesscontrol` official GitHub (`github.com/onury/accesscontrol`), accessed Dec 9, 2026.
