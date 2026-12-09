import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';
import { AccessLensConfig, provideAccessLens } from './config/accesslens-config';
import { PermissionStore } from './store/permission-store';
import { AccessLensService } from './services/accesslens.service';
import { EvaluationResult, PermissionCheck, PermissionToken } from './types/permission-types';

/**
 * Strongly typed testing harness connected to the active `PermissionStore`
 * and central `evaluatePermissionCheck` evaluator.
 */
export interface AccessLensTestHarness {
  /**
   * Grants one or more permission tokens in the active store.
   */
  grant(permission: PermissionToken | readonly PermissionToken[]): void;

  /**
   * Revokes one or more permission tokens from the active store.
   */
  revoke(permission: PermissionToken | readonly PermissionToken[]): void;

  /**
   * Replaces the active store's permissions with the supplied tokens.
   */
  setPermissions(permissions: PermissionToken | readonly PermissionToken[]): void;

  /**
   * Clears all held permissions and active roles from the active store.
   */
  clear(): void;

  /**
   * Replaces active roles in the active store.
   */
  setRoles(roles: string | readonly string[]): void;

  /**
   * Grants one or more roles in the active store.
   */
  grantRole(role: string | readonly string[]): void;

  /**
   * Revokes one or more roles in the active store.
   */
  revokeRole(role: string | readonly string[]): void;

  /**
   * Clears all active roles in the active store.
   */
  clearRoles(): void;

  /**
   * Checks whether a single permission token is currently held.
   */
  has(permission: unknown): boolean;

  /**
   * Evaluates a permission check using the central evaluator and returns whether access is granted.
   */
  check(config: unknown): boolean;

  /**
   * Evaluates a permission check using the central evaluator and returns the full `EvaluationResult`.
   */
  checkResult(config: unknown): EvaluationResult;
}

/**
 * Creates an `AccessLensTestHarness` bound to the active Angular `PermissionStore`
 * in the current injection context.
 *
 * Must be invoked inside an Angular injection context (for example,
 * `TestBed.runInInjectionContext(() => createAccessLensTestHarness())`).
 *
 * @throws Error if called outside an Angular injection context.
 */
export function createAccessLensTestHarness(): AccessLensTestHarness {
  let store: PermissionStore;
  try {
    store = inject(PermissionStore);
  } catch {
    throw new Error(
      'AccessLens: createAccessLensTestHarness() must be called within an Angular injection context (for example, TestBed.runInInjectionContext(() => createAccessLensTestHarness())).'
    );
  }

  return Object.freeze({
    grant: (permission: PermissionToken | readonly PermissionToken[]) => store.grant(permission),
    revoke: (permission: PermissionToken | readonly PermissionToken[]) => store.revoke(permission),
    setPermissions: (permissions: PermissionToken | readonly PermissionToken[]) =>
      store.set(permissions),
    clear: () => store.clear(),
    setRoles: (roles: string | readonly string[]) => store.setRoles(roles),
    grantRole: (role: string | readonly string[]) => store.grantRole(role),
    revokeRole: (role: string | readonly string[]) => store.revokeRole(role),
    clearRoles: () => store.clearRoles(),
    has: (permission: unknown) => store.has(permission as PermissionToken),
    check: (config: unknown) => store.check(config as PermissionCheck).granted,
    checkResult: (config: unknown) => store.check(config as PermissionCheck),
  });
}

/**
 * Optional configuration for `provideAccessLensTesting`, extending `AccessLensConfig`
 * with test-only `initialRoles` seeding.
 */
export interface AccessLensTestingConfig extends AccessLensConfig {
  /**
   * Optional initial active roles resolved via `roleMap` and combined (union)
   * with `initialPermissions` in the active `PermissionStore`.
   */
  readonly initialRoles?: string | readonly string[];
}

/**
 * Configures AccessLens for testing in Angular `TestBed`.
 *
 * Pre-populates the in-memory `PermissionStore` with the provided initial permissions
 * and optional `config.initialRoles` (resolved as a union via `roleMap`), and registers
 * `AccessLensConfig` for diagnostics/role-map testing scoped to the current `TestBed` environment.
 *
 * @param initialPermissions Optional initial direct permission tokens to seed the store with.
 * @param config Optional `AccessLensTestingConfig` for `roleMap`, `initialRoles`, and diagnostics testing.
 * @returns Angular EnvironmentProviders for `TestBed.configureTestingModule({ providers: [...] })`
 *
 * @example
 * ```typescript
 * await TestBed.configureTestingModule({
 *   imports: [UserProfileComponent],
 *   providers: [
 *     provideAccessLensTesting(['employees:view'], {
 *       roleMap: { Manager: ['employees:edit'] },
 *       initialRoles: ['Manager'],
 *     })
 *   ]
 * }).compileComponents();
 * ```
 */
export function provideAccessLensTesting(
  initialPermissions: readonly PermissionToken[] | PermissionToken = [],
  config?: AccessLensTestingConfig
): EnvironmentProviders {
  const baseProviders = [
    PermissionStore,
    AccessLensService,
    provideEnvironmentInitializer(() => {
      const store = inject(PermissionStore);
      if (typeof initialPermissions === 'string' && initialPermissions.trim().length > 0) {
        store.set([initialPermissions.trim()]);
      } else if (Array.isArray(initialPermissions) && initialPermissions.length > 0) {
        store.set(initialPermissions);
      } else {
        store.clear();
      }

      if (config?.initialRoles !== undefined) {
        store.setRoles(config.initialRoles);
      }
    }),
  ];

  if (config !== undefined) {
    const runtimeConfig: AccessLensConfig = {
      ...(config.enableDevLogging !== undefined ? { enableDevLogging: config.enableDevLogging } : {}),
      ...(config.onAccessDenied !== undefined ? { onAccessDenied: config.onAccessDenied } : {}),
      ...(config.roleMap !== undefined ? { roleMap: config.roleMap } : {}),
    };
    return makeEnvironmentProviders([...baseProviders, provideAccessLens(runtimeConfig)]);
  }

  return makeEnvironmentProviders(baseProviders);
}
