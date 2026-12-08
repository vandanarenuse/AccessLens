import { computed, inject, Injectable, Signal } from '@angular/core';
import { AccessLensDiagnostics } from '../config/accesslens-config';
import { PermissionStore } from '../store/permission-store';
import { evaluatePermissionCheck } from '../evaluator/permission-evaluator';
import {
  EvaluationResult,
  PermissionCheck,
  PermissionToken,
} from '../types/permission-types';

/**
 * Primary reactive service for AccessLens permission management.
 *
 * Exposes fine-grained Angular Signals for permissions checks in components and templates
 * (e.g., modern `@if (accessLens.has('reports:export')())` control flow), as well as mutation
 * methods for runtime grants, revocations, and lifecycle resets.
 *
 * SECURITY NOTICE:
 * Client-side permission checks are strictly User Experience (UX) controls.
 * They MUST NOT be relied upon as a replacement for server-side authorization.
 */
@Injectable({
  providedIn: 'root',
})
export class AccessLensService {
  private readonly store = inject(PermissionStore);
  private readonly diagnostics = inject(AccessLensDiagnostics);

  /**
   * Returns a reactive, read-only `Signal<boolean>` that evaluates whether the given
   * permission token is currently held.
   *
   * Updates automatically when permissions are granted, revoked, replaced, or cleared.
   * If the input is not a valid permission token, the signal safely evaluates to false (fail-closed).
   *
   * @param permission The permission token string to evaluate.
   * @returns Read-only Signal resolving to true if held, false otherwise.
   *
   * @example
   * ```html
   * @if (accessLens.has('reports:export')()) {
   *   <button (click)="export()">Export</button>
   * }
   * ```
   */
  public has(permission: unknown): Signal<boolean> {
    return computed(() => this.store.has(permission));
  }

  /**
   * Returns a reactive, read-only `Signal<boolean>` that evaluates the provided
   * permission check configuration against held permissions using the central evaluator.
   *
   * Updates automatically when held permissions change.
   *
   * @param config The permission check configuration containing requested permissions and strategy.
   * @returns Read-only Signal resolving to true if granted, false otherwise.
   *
   * @example
   * ```typescript
   * readonly canManageUsers = this.accessLens.check({
   *   permissions: ['users:create', 'users:delete'],
   *   strategy: 'all'
   * });
   * ```
   */
  public check(config: unknown): Signal<boolean> {
    return computed(() => this.store.check(config).granted);
  }

  /**
   * Returns a reactive, read-only `Signal<EvaluationResult>` containing the complete
   * structured evaluation result (decision, strategy, missing permissions, reason code).
   *
   * @param config The permission check configuration to evaluate.
   * @returns Read-only Signal resolving to the EvaluationResult.
   */
  public checkResult(config: unknown): Signal<EvaluationResult> {
    return computed(() => this.store.check(config));
  }

  /**
   * Evaluates a permission check immediately against the current in-memory permission set.
   * Does not create a Signal; ideal for route guards, interceptors, and one-off imperative checks.
   *
   * @param config The permission check configuration.
   * @returns Immediate EvaluationResult.
   */
  public checkImmediate(config: unknown): EvaluationResult {
    const result = this.store.check(config);
    if (!result.granted) {
      this.diagnostics.reportDenial('service', result);
    }
    return result;
  }

  /**
   * Simulates an evaluation check against an arbitrary hypothetical set of permissions.
   *
   * Does NOT alter, read, or mutate the active in-memory permission store.
   * Reuses the exact pure Central Evaluator to provide deterministic, explainable results.
   *
   * @param hypotheticalHeld Permissions that the hypothetical subject possesses.
   * @param checkConfig The permission check requirement to test.
   * @returns Deterministic EvaluationResult explaining granted or denied decision.
   *
   * @example
   * ```typescript
   * const result = accessLens.simulate(['reports:view'], {
   *   permissions: ['reports:view', 'reports:export'],
   *   strategy: 'all'
   * });
   * console.log(result.granted); // false
   * console.log(result.missing); // ['reports:export']
   * ```
   */
  public simulate(
    hypotheticalHeld: ReadonlySet<PermissionToken> | readonly PermissionToken[] | unknown,
    checkConfig: unknown
  ): EvaluationResult {
    return evaluatePermissionCheck(hypotheticalHeld, checkConfig);
  }

  /**
   * Grants one or more permission tokens.
   * Throws a TypeError if any token is empty, whitespace-only, or not a string.
   *
   * @param permission Single token or array of tokens to grant.
   */
  public grant(permission: unknown): void {
    this.store.grant(permission);
  }

  /**
   * Revokes one or more permission tokens.
   * Throws a TypeError if any token is empty, whitespace-only, or not a string.
   *
   * @param permission Single token or array of tokens to revoke.
   */
  public revoke(permission: unknown): void {
    this.store.revoke(permission);
  }

  /**
   * Replaces the entire permission set with new tokens.
   * Typically invoked upon user login after receiving claims/permissions from the backend.
   *
   * @param permissions Array or single permission token string.
   */
  public set(permissions: unknown): void {
    this.store.set(permissions);
  }

  /**
   * Clears all held permissions.
   * Typically invoked upon user logout or session expiration.
   */
  public clear(): void {
    this.store.clear();
  }

  /**
   * Returns an immutable snapshot Set of currently held permissions.
   * Mutation attempts on the returned Set throw an explicit Error.
   */
  public snapshot(): ReadonlySet<PermissionToken> {
    return this.store.permissions();
  }
}

