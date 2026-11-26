import {
  Directive,
  inject,
  Input,
  OnDestroy,
  signal,
  TemplateRef,
  ViewContainerRef,
  effect,
} from '@angular/core';
import { PermissionStore } from '../store/permission-store';
import {
  PermissionCheck,
  PermissionStrategy,
  PermissionToken,
} from '../types/permission-types';

/**
 * Structural directive that conditionally renders an embedded template based on held permissions.
 *
 * Supports single and multi-permission checks, 'any' and 'all' strategies, and an optional fallback
 * 'else' template reference.
 *
 * Automatically and reactively responds to runtime permission changes (grants, revocations, replacements)
 * without requiring page refresh. When access is revoked, protected embedded views are completely
 * destroyed, disposing child components, DOM nodes, and bound event listeners.
 *
 * @example
 * ```html
 * <!-- Single permission check -->
 * <button *hasPermission="'reports:export'">Export CSV</button>
 *
 * <!-- Multi-permission check with 'any' strategy and fallback -->
 * <div *hasPermission="['reports:view', 'admin:all']; strategy: 'any'; else unauthorized">
 *   <app-report-viewer />
 * </div>
 * <ng-template #unauthorized>
 *   <p>You do not have permission to view reports.</p>
 * </ng-template>
 * ```
 *
 * SECURITY NOTICE:
 * Client-side UI toggling is purely an aid for User Experience (UX). It is NOT a security boundary.
 * All sensitive operations and data MUST be authorized by the backend server.
 */
@Directive({
  selector: '[hasPermission]',
  standalone: true,
})
export class HasPermissionDirective implements OnDestroy {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly store = inject(PermissionStore);

  // Reactive signals capturing directive inputs
  private readonly permissionsSignal = signal<
    PermissionToken | readonly PermissionToken[] | null | undefined
  >(undefined);
  private readonly strategySignal = signal<PermissionStrategy | undefined>(undefined);
  private readonly elseTemplateSignal = signal<TemplateRef<unknown> | null | undefined>(undefined);

  // Tracks current rendering state to avoid unnecessary DOM recreation
  private currentRenderedView: 'then' | 'else' | 'none' = 'none';
  private currentElseRef: TemplateRef<unknown> | null | undefined = undefined;

  /**
   * One or more permission tokens required to render the protected content.
   */
  @Input('hasPermission')
  public set hasPermission(
    value: PermissionToken | readonly PermissionToken[] | null | undefined
  ) {
    this.permissionsSignal.set(value);
  }

  /**
   * Evaluation strategy: 'all' requires every permission; 'any' requires at least one.
   * Defaults to 'all' (fail-closed) when omitted.
   */
  @Input('hasPermissionStrategy')
  public set hasPermissionStrategy(value: PermissionStrategy | undefined) {
    this.strategySignal.set(value);
  }

  /**
   * Optional fallback template reference to display when access is denied.
   */
  @Input('hasPermissionElse')
  public set hasPermissionElse(value: TemplateRef<unknown> | null | undefined) {
    this.elseTemplateSignal.set(value);
  }

  constructor() {
    // Reactive effect tracking held permissions and directive inputs
    effect(() => {
      // Register dependency on the store's held permissions signal
      const _heldSnapshot = this.store.permissions();
      const requested = this.permissionsSignal();
      const strategy = this.strategySignal();
      const elseTpl = this.elseTemplateSignal();

      this.updateView(requested, strategy, elseTpl);
    });
  }

  /**
   * Evaluates permissions and reconciles the DOM state.
   */
  private updateView(
    requested: PermissionToken | readonly PermissionToken[] | null | undefined,
    strategy: PermissionStrategy | undefined,
    elseTemplate: TemplateRef<unknown> | null | undefined
  ): void {
    // Fail-closed if requested permissions input is null or undefined
    if (requested === null || requested === undefined) {
      this.renderElseOrNone(elseTemplate);
      return;
    }

    const checkConfig: PermissionCheck = {
      permissions: requested,
      ...(strategy !== undefined ? { strategy } : {}),
    };

    const result = this.store.check(checkConfig);

    if (result.granted) {
      // Only create embedded view if not already showing 'then'
      if (this.currentRenderedView !== 'then') {
        this.clearActiveViews();
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.currentRenderedView = 'then';
      }
    } else {
      this.renderElseOrNone(elseTemplate);
    }
  }

  /**
   * Renders the fallback else template or clears the view container if no fallback provided.
   */
  private renderElseOrNone(elseTemplate: TemplateRef<unknown> | null | undefined): void {
    if (elseTemplate) {
      // Recreate only if not already rendering this exact else template
      if (this.currentRenderedView !== 'else' || this.currentElseRef !== elseTemplate) {
        this.clearActiveViews();
        this.viewContainer.createEmbeddedView(elseTemplate);
        this.currentRenderedView = 'else';
        this.currentElseRef = elseTemplate;
      }
    } else {
      if (this.currentRenderedView !== 'none') {
        this.clearActiveViews();
        this.currentRenderedView = 'none';
        this.currentElseRef = undefined;
      }
    }
  }

  /**
   * Destroys all active embedded views, freeing memory and attached event listeners.
   */
  private clearActiveViews(): void {
    this.viewContainer.clear();
  }

  public ngOnDestroy(): void {
    this.clearActiveViews();
    this.currentRenderedView = 'none';
    this.currentElseRef = undefined;
  }
}

