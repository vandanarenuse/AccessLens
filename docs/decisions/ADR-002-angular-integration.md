# ADR-002: Angular Integration Architecture: Structural Directive, Signals API, and Functional Router Guards

* **Status:** Accepted  
* **Date:** 2026-10-29  
* **Author:** AccessLens Engineering Team  
* **Deciders:** AccessLens Technical Lead, Architecture Committee  

---

## 1. Context and Problem Statement

Modern Angular applications (Angular 18 through 21) have shifted decisively toward standalone architectures:
1. `NgModule` patterns are legacy; applications are configured via standalone `bootstrapApplication` and `provide*` functions.
2. Template control flow has modernized to `@if` blocks alongside traditional structural directives.
3. Class-based route guards (`CanActivate` interfaces) have been deprecated in favor of lightweight functional guards (`CanActivateFn`).
4. Angular 18 introduced `RedirectCommand` to natively bundle redirection targets with explicit navigation options (`skipLocationChange`, `replaceUrl`).

Existing permission libraries (`ngx-permissions`, `ngx-security`) were built for legacy Angular architectures, relying on `NgModules`, class guards, and custom pipe workarounds. AccessLens requires a modern, clean integration that feels native to Angular 21 while maintaining strict resource cleanup and fail-closed security.

---

## 2. Decision

We will deliver a unified Angular integration layer providing:
1. A structural directive: `*hasPermission`.
2. A reactive Signal API for direct use in `@if` blocks and TypeScript code.
3. A functional route guard factory: `permissionGuard()`.
4. Two realistic permission configurations (Admin and Staff) demonstrated in the demo harness.

### 2.1 Dual Template Access: Directive + Signals API
Both APIs will delegate to the single central pure evaluator:

#### Structural Directive (`HasPermissionDirective`):
```typescript
@Directive({
  selector: '[hasPermission]',
  standalone: true,
})
export class HasPermissionDirective {
  // Supports: *hasPermission="'users:manage'"
  // Supports: *hasPermission="['reports:view', 'reports:export']; strategy: 'all'; else unauthorizedTpl"
  @Input('hasPermission') public set permissions(value: string | readonly string[]);
  @Input('hasPermissionStrategy') public set strategy(value: PermissionStrategy);
  @Input('hasPermissionElse') public set elseTemplate(value: TemplateRef<unknown> | null);
}
```
**DOM Cleanup Lifecycle Guarantee:**
When an authorization check transitions from granted to denied (e.g. via runtime `revoke()`), the directive calls `this.viewContainer.clear()`. This completely destroys the `EmbeddedViewRef`, guaranteeing that all DOM nodes, child components, event bindings, and child subscriptions are disposed of cleanly.

#### Reactive Signal API:
```typescript
@Injectable({ providedIn: 'root' })
export class AccessLensService {
  // Returns a reactive Signal<boolean>
  public has(permission: string): Signal<boolean>;

  // Evaluates multi-permission checks reactively
  public check(check: PermissionCheck): Signal<boolean>;
}
```
**Template Usage with Angular Control Flow:**
```html
@if (accessLens.has('reports:export')()) {
  <button (click)="exportCsv()">Export CSV</button>
} @else {
  <span class="text-muted">Export disabled</span>
}
```

### 2.2 Functional Route Guard Factory (`permissionGuard`)
We will provide a functional route guard factory returning an Angular `CanActivateFn`:
```typescript
export interface RoutePermissionConfig extends PermissionCheck {
  readonly redirectTo?: string | readonly unknown[];
  readonly replaceUrl?: boolean;
  readonly skipLocationChange?: boolean;
}

export function permissionGuard(config: RoutePermissionConfig): CanActivateFn {
  return (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
    const service = inject(AccessLensService);
    const router = inject(Router);

    const result = service.checkImmediate(config);
    if (result.granted) {
      return true;
    }

    if (config.redirectTo) {
      const targetTree = typeof config.redirectTo === 'string'
        ? router.parseUrl(config.redirectTo)
        : router.createUrlTree(config.redirectTo as unknown[]);

      return new RedirectCommand(targetTree, {
        replaceUrl: config.replaceUrl ?? true,
        skipLocationChange: config.skipLocationChange ?? false,
      });
    }

    // Fail-closed default: deny navigation entirely if no redirect specified
    return false;
  };
}
```

### 2.3 Two Realistic Domain Configurations (Admin vs Staff)
To satisfy the mandatory requirement for two permission configurations without binding the core library to domain specifics, the library remains domain-agnostic, while the integration demo configures:
1. **Admin Configuration:** `['reports:view', 'reports:export', 'users:manage', 'settings:write']`. Full access across all screens and features.
2. **Staff Configuration:** `['reports:view']`. Read-only report viewer; action buttons and management screens are inaccessible and automatically redirect.

---

## 3. Rationale & Alternatives Considered

### 3.1 Why Provide Both Directive and Signals API?
* **Developer Choice & Paradigm Alignment:** Angular developers using traditional micro-syntax appreciate `*hasPermission="...; else tpl"`, while developers adopting modern Angular 17+ control flow prefer `@if (accessLens.has(...)())`. Providing both backed by the exact same central evaluator guarantees zero divergence and maximum developer productivity.

### 3.2 Why Use `RedirectCommand` in Route Guards?
* **Modern Navigation Management:** Returning `false` from a guard cancels navigation silently, often leaving users stranded on an unresponsive screen. `RedirectCommand` smoothly transitions the user to an `/unauthorized` or `/login` screen while preserving router history cleanups (`replaceUrl`).

### 3.3 Alternatives Considered and Rejected
* **Alternative 1: Class-based `CanActivate` Guard.**
  * *Reason for Rejection:* Deprecated by the Angular core team since Angular 15. Functional guards are tree-shakable, simpler to unit test, and standard in Angular 21.
* **Alternative 2: Pipe-based authorization (`'edit' | hasPermission`).**
  * *Reason for Rejection:* Template pipes cannot manage the creation and destruction of DOM views or provide an `else` fallback template.
* **Alternative 3: Hardcoding "Admin" and "Staff" into the library core.**
  * *Reason for Rejection:* Violates separation of concerns. A reusable open-source library must be domain-agnostic; configurations belong in host applications.

---

## 4. Consequences

### Positive Consequences
* 100% Standalone and Zoneless-compatible.
* First-class Angular 21 developer experience supporting both `@if` and structural directives.
* Clean DOM and memory disposal on authorization revocation.
* Robust, testable route protection with fail-closed redirect commands.

### Negative / Mitigated Consequences
* Developers must remember to invoke the signal `accessLens.has(...)()` when using `@if`. (Mitigated: Comprehensive documentation, typing hints, and lint rules).

