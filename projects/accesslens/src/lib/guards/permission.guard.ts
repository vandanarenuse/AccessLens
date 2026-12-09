import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  PRIMARY_OUTLET,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AccessLensDiagnostics } from '../config/accesslens-config';
import { PermissionStore } from '../store/permission-store';
import { PermissionCheck, PermissionStrategy, PermissionToken } from '../types/permission-types';

/**
 * Configuration options for route authorization protection.
 */
export interface RoutePermissionConfig {
  /**
   * One or more permission tokens required to activate this route.
   */
  readonly permissions: PermissionToken | readonly PermissionToken[];

  /**
   * Evaluation strategy: 'all' requires every permission; 'any' requires at least one.
   * Defaults to 'all' (fail-closed) when omitted.
   */
  readonly strategy?: PermissionStrategy;

  /**
   * Optional target route to redirect to if authorization is denied.
   * Can be a string path (e.g. '/unauthorized') or an array of router command segments.
   * If omitted, navigation is cancelled without redirection (returns false).
   */
  readonly redirectTo?: string | readonly unknown[];

  /**
   * Whether to replace the current history entry when redirecting.
   * Defaults to true to prevent back-button traps to unauthorized views.
   */
  readonly replaceUrl?: boolean;

  /**
   * Whether to navigate without altering the browser address bar URL.
   * Defaults to false.
   */
  readonly skipLocationChange?: boolean;
}

/**
 * Functional route guard factory creating a `CanActivateFn` that enforces permission checks
 * using the AccessLens Central Evaluator.
 *
 * Denies navigation if permissions are missing, empty, invalid, or uninitialized (fail-closed).
 * Upon denial, redirects to the configured `redirectTo` route using Angular's `RedirectCommand`,
 * or returns `false` if no redirect route is provided.
 *
 * Automatically guards against redirect loops by verifying that the target redirect path
 * does not match the attempted route. Does not append sensitive permission tokens to redirect URLs.
 *
 * @param config The route permission and redirection configuration.
 * @returns A functional Angular `CanActivateFn`.
 *
 * @example
 * ```typescript
 * export const routes: Routes = [
 *   {
 *     path: 'admin',
 *     component: AdminDashboardComponent,
 *     canActivate: [
 *       permissionGuard({
 *         permissions: ['users:manage'],
 *         redirectTo: '/unauthorized'
 *       })
 *     ]
 *   }
 * ];
 * ```
 *
 * SECURITY NOTICE:
 * Client-side route guards prevent unauthorized UI view rendering for enhanced UX.
 * They DO NOT prevent direct HTTP API access. All backend endpoints must enforce authorization
 * independently on every request.
 */
export function permissionGuard(config: RoutePermissionConfig): CanActivateFn {
  return (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
    const store = inject(PermissionStore);
    const router = inject(Router);
    const diagnostics = inject(AccessLensDiagnostics);

    // Fail-closed check if config is not a valid object
    if (typeof config !== 'object' || config === null) {
      diagnostics.reportDenial('guard', store.check(config as PermissionCheck));
      return false;
    }

    // Fail-closed check using the central evaluator
    const checkConfig: PermissionCheck = {
      permissions: config.permissions,
      ...(config.strategy !== undefined ? { strategy: config.strategy } : {}),
    };

    const result = store.check(checkConfig);

    if (result.granted) {
      return true;
    }

    diagnostics.reportDenial('guard', result);

    // Authorization denied: check for configured redirection target
    if (config.redirectTo !== undefined && config.redirectTo !== null) {
      let targetTree: UrlTree;

      if (typeof config.redirectTo === 'string' && config.redirectTo.trim().length > 0) {
        targetTree = router.parseUrl(config.redirectTo.trim());
      } else if (Array.isArray(config.redirectTo) && config.redirectTo.length > 0) {
        targetTree = router.createUrlTree(config.redirectTo as unknown[]);
      } else {
        // Malformed or empty redirect target: fail-closed by aborting navigation
        return false;
      }

      // Safeguard against redirect loops using Router UrlTree primary path segments
      // (catches query-param and fragment variations on the same redirect target)
      const currentTree = router.parseUrl(state.url);
      if (arePrimaryRouteSegmentsEqual(currentTree, targetTree)) {
        return false;
      }

      return new RedirectCommand(targetTree, {
        replaceUrl: config.replaceUrl ?? true,
        skipLocationChange: config.skipLocationChange ?? false,
      });
    }

    // If no redirect is specified, fail-closed by cancelling navigation
    return false;
  };
}

function arePrimaryRouteSegmentsEqual(a: UrlTree, b: UrlTree): boolean {
  const segsA = a.root.children[PRIMARY_OUTLET]?.segments ?? [];
  const segsB = b.root.children[PRIMARY_OUTLET]?.segments ?? [];
  if (segsA.length !== segsB.length) {
    return false;
  }
  for (let i = 0; i < segsA.length; i++) {
    if (segsA[i].path !== segsB[i].path) {
      return false;
    }
  }
  return true;
}
