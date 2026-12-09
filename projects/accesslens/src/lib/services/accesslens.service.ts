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
 * Exposes fine-grained Angular Signals for permission checks in components and templates
 * (e.g., storing `readonly canExport = this.accessLens.has('reports:export');` as a class field
 * and reading `@if (canExport())` in control flow), as well as mutation methods for runtime
 * grants, revocations, and lifecycle resets.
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
   * Store the returned Signal as a component/service class field instead of calling `has(...)()`
   * inline inside a template expression, so Angular creates the `computed()` Signal once.
   *
   * @param permission The permission token string to evaluate.
   * @returns Read-only Signal resolving to true if held, false otherwise.
   *
   * @example
   * ```typescript
   * // Component class:
   * readonly canExport = this.accessLens.has('reports:export');
   * ```
   * ```html
   * @if (canExport()) {
   *   <button (click)="export()">Export</button>
   * }
   * ```
   */
  public has(permission: PermissionToken): Signal<boolean> {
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
  public check(config: PermissionCheck): Signal<boolean> {
    return computed(() => this.store.check(config).granted);
  }

  /**
   * Returns a reactive, read-only `Signal<EvaluationResult>` containing the complete
   * structured evaluation result (decision, strategy, missing permissions, reason code).
   *
   * @param config The permission check configuration to evaluate.
   * @returns Read-only Signal resolving to the EvaluationResult.
   */
  public checkResult(config: PermissionCheck): Signal<EvaluationResult> {
    return computed(() => this.store.check(config));
  }

  /**
   * Evaluates a permission check immediately against the current in-memory permission set.
   * Does not create a Signal; ideal for route guards, interceptors, and one-off imperative checks.
   *
   * @param config The permission check configuration.
   * @returns Immediate EvaluationResult.
   */
  public checkImmediate(config: PermissionCheck): EvaluationResult {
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
    hypotheticalHeld: ReadonlySet<PermissionToken> | readonly PermissionToken[],
    checkConfig: PermissionCheck
  ): EvaluationResult {
    return evaluatePermissionCheck(hypotheticalHeld, checkConfig);
  }

  /**
   * Grants one or more permission tokens.
   * Throws a TypeError if any token is empty, whitespace-only, or not a string.
   *
   * @param permission Single token or array of tokens to grant.
   */
  public grant(permission: PermissionToken | readonly PermissionToken[]): void {
    this.store.grant(permission);
  }

  /**
   * Revokes one or more permission tokens.
   * Throws a TypeError if any token is empty, whitespace-only, or not a string.
   *
   * @param permission Single token or array of tokens to revoke.
   */
  public revoke(permission: PermissionToken | readonly PermissionToken[]): void {
    this.store.revoke(permission);
  }

  /**
   * Replaces the entire permission set with new tokens.
   * Typically invoked upon user login after receiving claims/permissions from the backend.
   *
   * @param permissions Array or single permission token string.
   */
  public set(permissions: PermissionToken | readonly PermissionToken[]): void {
    this.store.set(permissions);
  }

  /**
   * Clears all held permissions and active roles.
   * Typically invoked upon user logout or session expiration.
   */
  public clear(): void {
    this.store.clear();
  }

  /**
   * Replaces active roles with the supplied role names and recomputes effective permissions.
   * Requires `roleMap` to be configured via `provideAccessLens({ roleMap })`.
   * Unknown roles fail closed (contribute zero permissions).
   *
   * @param roles Single role name or array of role names.
   */
  public setRoles(roles: string | readonly string[]): void {
    this.store.setRoles(roles);
  }

  /**
   * Grants one or more role names and recomputes effective permissions.
   * Unknown roles fail closed (contribute zero permissions).
   *
   * @param role Single role name or array of role names.
   */
  public grantRole(role: string | readonly string[]): void {
    this.store.grantRole(role);
  }

  /**
   * Revokes one or more role names and recomputes effective permissions.
   *
   * @param role Single role name or array of role names.
   */
  public revokeRole(role: string | readonly string[]): void {
    this.store.revokeRole(role);
  }

  /**
   * Clears all active roles while preserving directly assigned permissions.
   */
  public clearRoles(): void {
    this.store.clearRoles();
  }

  /**
   * Returns an immutable snapshot Set of currently active role names.
   */
  public rolesSnapshot(): ReadonlySet<string> {
    return this.store.roles();
  }

  /**
   * Returns an immutable snapshot Set of currently held permissions.
   * Mutation attempts on the returned Set throw an explicit Error.
   */
  public snapshot(): ReadonlySet<PermissionToken> {
    return this.store.permissions();
  }
}

