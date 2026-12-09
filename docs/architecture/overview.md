# AccessLens: Architecture Overview

**Author:** AccessLens Engineering Team  
**Status:** Approved for Implementation  
**Version:** 1.0.0  
**Target Platform:** Angular 20, 21, and 22 (`^20.0.0 || ^21.0.0 || ^22.0.0`), TypeScript 5.8–6.0, Node.js 20+ (22.22.3+ for Angular 22 CLI)  

---

## 1. Architectural Mission & Principles

**AccessLens** is a lightweight, standalone Angular permission-management library. It provides robust, fail-closed UI visibility control and route protection powered by Angular Signals, with zero third-party runtime dependencies and strictly enforced TypeScript typing.

### Core Principles
1. **Security by Default (Fail-Closed):** Any ambiguous, uninitialized, empty, or error state must deny access (`false`). Access is never granted by omission.
2. **Central Evaluator (DRY):** Directives, route guards, and component code must all route through the same pure, deterministic evaluator function.
3. **Signal-First Reactivity:** Real-time DOM and state synchronization through Angular Signals without manual RxJS subscription bookkeeping or memory leak hazards.
4. **Clean Resource Lifecycle:** Elements removed by authorization failure must have their embedded views destroyed completely, cleaning up child components, DOM nodes, and bound event listeners.
5. **No False Security:** Client-side permission checks are recognized strictly as user-experience (UX) and navigation enhancements; they never substitute for backend server-side authorization.

---

## 2. High-Level Architecture & Layer Separation

AccessLens strictly separates pure domain logic from Angular framework bindings:

```mermaid
flowchart TD
    subgraph CoreEngine["Core Engine (Framework-Agnostic Pure Logic)"]
        Types["Permission Types & Config<br><code>PermissionCheck</code>, <code>Strategy</code>"]
        Evaluator["Central Permission Evaluator<br><code>evaluatePermissionCheck()</code>"]
        Store["Permission State Store<br><code>signal&lt;ReadonlySet&lt;string&gt;&gt;</code>"]
    end

    subgraph AngularIntegration["Angular Integration Layer"]
        Service["AccessLensService<br>(Injectable Root API)"]
        Directive["HasPermissionDirective<br><code>*hasPermission</code>"]
        Guard["permissionGuard()<br><code>CanActivateFn + RedirectCommand</code>"]
        Testing["Testing Harness<br><code>provideAccessLensTesting()</code>"]
    end

    subgraph Application["Application Layer"]
        AppTemplates["Component Templates<br>(@if & *hasPermission)"]
        Router["Angular Router Config"]
    end

    Store --> Evaluator
    Evaluator --> Service
    Service --> Directive
    Service --> Guard
    Service --> Testing
    Directive --> AppTemplates
    Guard --> Router
```

### Layer Responsibilities
* **Layer 1: Strongly Typed Configuration & Models (`src/lib/types/`):**
  Defines contracts for permissions (`PermissionToken = string`), multi-permission evaluation rules (`PermissionCheck`), evaluation strategies (`'any' | 'all'`), evaluation results (`EvaluationResult`), and route guard metadata (`RoutePermissionConfig`).
* **Layer 2: Central Permission Evaluator (`src/lib/evaluator/`):**
  A pure, side-effect-free function:
  $$\text{evaluate}(P_{\text{held}}, C) \rightarrow R$$
  Given a set of held permissions $P_{\text{held}}$ and a check specification $C$, it deterministically returns a boolean outcome accompanied by diagnostic details (e.g., missing permissions).
* **Layer 3: Reactive In-Memory State Store (`src/lib/store/`):**
  Manages held permissions in an immutable `ReadonlySet<string>` wrapped in an Angular `signal`. Provides atomic mutation operations: `grant()`, `revoke()`, `set()`, `clear()`. State remains purely in-memory.
* **Layer 4: AccessLens Service (`src/lib/services/`):**
  The central Angular Injectable providing high-level developer ergonomics, computed signal accessors (`has()`, `check()`), and mutation APIs.
* **Layer 5: Angular UI Directives (`src/lib/directives/`):**
  `HasPermissionDirective` (`*hasPermission`) manages the creation and destruction of `EmbeddedViewRef` instances in a `ViewContainerRef`, supporting optional `else` fallback template references.
* **Layer 6: Functional Route Guards (`src/lib/guards/`):**
  `permissionGuard(config)` generates an Angular `CanActivateFn` that evaluates route permissions and returns `true` or an Angular 18+ `RedirectCommand`.
* **Layer 7: Testing Utilities (`src/lib/testing/`):**
  Supplies `provideAccessLensTesting(initialPermissions)` for fast, isolated unit testing without requiring mock boilerplate.

---

## 3. Detailed Component Interaction & Data Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Auth Process
    participant Service as AccessLensService
    participant Store as PermissionStore (Signal)
    participant Evaluator as Central Evaluator
    participant Directive as *hasPermission Directive
    participant ViewContainer as ViewContainerRef (DOM)

    User->>Service: set(['reports:view'])
    Service->>Store: update signal(ReadonlySet)
    Store-->>Directive: Signal notification (effect/computed)
    Directive->>Evaluator: evaluate(heldSet, checkConfig)
    Evaluator-->>Directive: EvaluationResult { granted: true }
    alt Granted
        Directive->>ViewContainer: createEmbeddedView(thenTemplate)
    else Denied
        Directive->>ViewContainer: clear() & createEmbeddedView(elseTemplate)
    end

    Note over User,ViewContainer: Runtime Revocation Event
    User->>Service: revoke('reports:view')
    Service->>Store: update signal(ReadonlySet)
    Store-->>Directive: Signal notification
    Directive->>Evaluator: evaluate(heldSet, checkConfig)
    Evaluator-->>Directive: EvaluationResult { granted: false }
    Directive->>ViewContainer: clear() (DOM destroyed, event listeners cleaned)
```

---

## 4. Evaluation Matrix & Behavioral Specifications

To guarantee enterprise reliability, the Central Evaluator enforces the following deterministic rules across all components:

| Scenario / Input | Strategy | Held Permissions | Evaluator Outcome | UI Behavior (`*hasPermission`) | Router Guard Behavior (`permissionGuard`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Normal Match (Single)** | N/A | `['reports:view']` | `granted: true` | Renders `then` template | Returns `true` (Allows navigation) |
| **Normal Match (Multi-All)** | `'all'` | `['reports:view', 'reports:export']` | `granted: true` | Renders `then` template | Returns `true` (Allows navigation) |
| **Partial Match (Multi-All)** | `'all'` | `['reports:view']` (needs export) | `granted: false` | Destroys view, renders `else` template | Denies; returns `RedirectCommand(fallback)` |
| **Normal Match (Multi-Any)** | `'any'` | `['reports:view']` | `granted: true` | Renders `then` template | Returns `true` (Allows navigation) |
| **Total Mismatch (Multi-Any)**| `'any'` | `['users:manage']` | `granted: false` | Destroys view, renders `else` template | Denies; returns `RedirectCommand(fallback)` |
| **Empty Check Array (`[]`)** | Any | `['reports:view']` | `granted: false` (Fail-closed) | Destroys view; logs warning in dev mode | Denies; returns `RedirectCommand(fallback)` |
| **Null / Undefined Token** | Any | Any | `granted: false` (Fail-closed) | Destroys view; logs warning in dev mode | Denies; returns `RedirectCommand(fallback)` |
| **Empty Held Store (Logged out)**| Any | `[]` (Empty Set) | `granted: false` | Destroys view, renders `else` template | Denies; returns `RedirectCommand(fallback)` |
| **Runtime Revocation** | Any | Permission removed at runtime | Transitions to `false` | Immediate DOM removal via `viewContainer.clear()` | Next route navigation denied |
| **Invalid Config / Exception** | Any | Any | `granted: false` (Fail-closed) | Destroys view; catches error safely | Denies; returns `RedirectCommand(fallback)` |

---

## 5. Security & Boundary Architecture

> [!CAUTION]
> **Client-Side Permission Boundary Disclaimer:**
> Client-side UI controls and route guards in Angular operate entirely in the user's browser runtime and memory. Any authenticated user with browser Developer Tools can inspect client-side bundles, alter JavaScript memory values, or forge HTTP network calls directly.
>
> Therefore:
> 1. AccessLens UI directives and route guards exist solely to provide an intuitive, responsive, and seamless **User Experience (UX)**.
> 2. AccessLens **MUST NEVER** be considered a security boundary.
> 3. Every protected business capability and data query **MUST** be independently authenticated and authorized by the server-side backend on every HTTP request.

---

## 6. Two Realistic Domain Configurations (Admin vs Staff)

To ensure broad applicability without baking domain coupling into the core library, the library remains domain-agnostic (`string` tokens), while the integration showcase implements two realistic permission configurations:

### Configuration 1: Administrator Profile
```typescript
export const ADMIN_PERMISSIONS: readonly string[] = [
  'reports:view',
  'reports:export',
  'users:manage',
  'settings:write',
];
```
* **Capabilities:** Unrestricted access to view reports, trigger CSV exports, access the user management administration screen, and edit application configuration.

### Configuration 2: Staff / Operational Profile
```typescript
export const STAFF_PERMISSIONS: readonly string[] = [
  'reports:view',
];
```
* **Capabilities:** Restricted access allowing report viewing. Export action buttons are removed from the DOM, and navigating to the administration route results in an immediate `RedirectCommand` to an unauthorized warning screen.

---

## 7. Diagnostics and Telemetry (Implemented in `v0.3.0`)

AccessLens provides `provideAccessLens(config?: AccessLensConfig)` and `ACCESS_LENS_CONFIG` for safe, opt-in diagnostic telemetry:
* `enableDevLogging` *(default `false`)*: When `true` and Angular `isDevMode()` is `true`, logs safe summary metadata (`source`, `reasonCode`, `strategy`, `missingCount`, `matchedCount`) via `console.warn`. Inert in production mode.
* `onAccessDenied`: Optional callback invoked at imperative/effect enforcement boundaries (`HasPermissionDirective` on new denied state, `permissionGuard` on denied navigation, and `AccessLensService.checkImmediate`). Exceptions thrown by the callback are caught and isolated safely.
* **Privacy & Purity Invariant:** Permission tokens, user IDs, route URLs, and PII are never emitted. Pure reactive reads (`has()`, `check()`, `checkResult()`) and `simulate()` remain side-effect-free.

---

## 8. Runtime Role-to-Permission Resolution (`v0.4.0` Candidate)

`AccessLensConfig.roleMap` allows applications to register a static `RolePermissionMap` via `provideAccessLens({ roleMap })`:
* `PermissionStore` validates `roleMap` via `validateRolePermissionMap()` and stores it in a prototype-safe `ReadonlyMap` (failing closed to an empty map if invalid).
* Active roles (`setRoles`, `grantRole`, `revokeRole`, `clearRoles`) and directly assigned permissions (`set`, `grant`, `revoke`) are stored in separate private Signals and combined via `computed()` into an `ImmutablePermissionSet` union.
* `clear()` resets both roles and direct permissions on logout, and all UI/route checks continue flowing through `evaluatePermissionCheck()`.
* Integrated into `projects/accesslens-demo` via `provideAccessLens({ roleMap: DEMO_ROLE_MAP })` (`WorkforceManager` / `AnalyticsLead` / `Admin` / `Staff` / `Guest`) and verified across Angular 20, 21, and 22 candidate consumer builds and tests.

