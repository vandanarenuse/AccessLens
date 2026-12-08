import {
  EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';
import { AccessLensConfig, provideAccessLens } from './config/accesslens-config';
import { PermissionStore } from './store/permission-store';
import { AccessLensService } from './services/accesslens.service';
import { EvaluationResult, PermissionToken } from './types/permission-types';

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
   * Clears all held permissions from the active store.
   */
  clear(): void;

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
    has: (permission: unknown) => store.has(permission),
    check: (config: unknown) => store.check(config).granted,
    checkResult: (config: unknown) => store.check(config),
  });
}

/**
 * Configures AccessLens for testing in Angular `TestBed`.
 *
 * Pre-populates the in-memory `PermissionStore` with the provided initial permissions
 * and optionally registers `AccessLensConfig` for diagnostics testing, scoped to the
 * current `TestBed` environment.
 *
 * @param initialPermissions Optional initial permission tokens to seed the store with.
 * @param config Optional `AccessLensConfig` for diagnostics/callback testing.
 * @returns Angular EnvironmentProviders for `TestBed.configureTestingModule({ providers: [...] })`
 *
 * @example
 * ```typescript
 * await TestBed.configureTestingModule({
 *   imports: [UserProfileComponent],
 *   providers: [
 *     provideAccessLensTesting(['employees:view', 'employees:edit'])
 *   ]
 * }).compileComponents();
 * ```
 */
export function provideAccessLensTesting(
  initialPermissions: readonly PermissionToken[] | PermissionToken = [],
  config?: AccessLensConfig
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
    }),
  ];

  if (config !== undefined) {
    return makeEnvironmentProviders([...baseProviders, provideAccessLens(config)]);
  }

  return makeEnvironmentProviders(baseProviders);
}
