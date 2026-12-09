import { computed, inject, Injectable, signal, Signal } from '@angular/core';
import { ACCESS_LENS_CONFIG } from '../config/accesslens-config';
import { evaluatePermissionCheck } from '../evaluator/permission-evaluator';
import {
  EvaluationResult,
  isValidPermissionToken,
  PermissionCheck,
  PermissionToken,
} from '../types/permission-types';
import { validateRolePermissionMap } from '../validator/permission-validator';

/**
 * Module-private WeakMap holding the encapsulated Set of permission tokens.
 *
 * Threat Model:
 * 1. Prototype Hijacking: Because ImmutablePermissionSet does not inherit from Set.prototype,
 *    invocations of Set.prototype.add.call(snapshot, ...), delete.call, or clear.call fail
 *    with a native TypeError (incompatible receiver).
 * 2. Property Inspection / Reflection: Because data is held in this module-scoped WeakMap,
 *    no internal Set reference is stored on the instance itself. Object.getOwnPropertyNames(),
 *    Object.getOwnPropertySymbols(), Reflect.get(), and ordinary property access (e.g. snapshot._data)
 *    yield undefined and cannot access or mutate the underlying collection.
 * 3. Tampering: Object.freeze(this) prevents property definition, modification, or prototype reassignment.
 */
const internalStorage = new WeakMap<ImmutablePermissionSet, Set<PermissionToken>>();

/**
 * Custom ReadonlySet implementation backed by an encapsulated Set in private storage.
 */
export class ImmutablePermissionSet implements ReadonlySet<PermissionToken> {
  constructor(source: Iterable<PermissionToken>) {
    internalStorage.set(this, new Set(source));
    Object.freeze(this);
  }

  public has(value: PermissionToken): boolean {
    return internalStorage.get(this)?.has(value) ?? false;
  }

  public get size(): number {
    return internalStorage.get(this)?.size ?? 0;
  }

  public forEach(
    callbackfn: (
      value: PermissionToken,
      value2: PermissionToken,
      set: ReadonlySet<PermissionToken>
    ) => void,
    thisArg?: unknown
  ): void {
    const data = internalStorage.get(this);
    if (data) {
      data.forEach((val, val2) => callbackfn.call(thisArg, val, val2, this));
    }
  }

  public entries(): SetIterator<[PermissionToken, PermissionToken]> {
    const data = internalStorage.get(this);
    return data ? data.entries() : new Set<PermissionToken>().entries();
  }

  public keys(): SetIterator<PermissionToken> {
    const data = internalStorage.get(this);
    return data ? data.keys() : new Set<PermissionToken>().keys();
  }

  public values(): SetIterator<PermissionToken> {
    const data = internalStorage.get(this);
    return data ? data.values() : new Set<PermissionToken>().values();
  }

  public [Symbol.iterator](): SetIterator<PermissionToken> {
    const data = internalStorage.get(this);
    return data ? data[Symbol.iterator]() : new Set<PermissionToken>()[Symbol.iterator]();
  }
}

/**
 * Validates and extracts an array of normalized permission tokens from external input.
 * Throws a TypeError if any token is empty, whitespace-only, or not a string.
 */
function extractValidTokens(input: unknown): PermissionToken[] {
  if (typeof input === 'string') {
    if (!isValidPermissionToken(input)) {
      throw new TypeError(
        'AccessLens: Permission token must be a non-empty, non-whitespace string.'
      );
    }
    return [input.trim()];
  }

  if (Array.isArray(input)) {
    const tokens: PermissionToken[] = [];
    for (const item of input) {
      if (!isValidPermissionToken(item)) {
        throw new TypeError(
          'AccessLens: Every permission token in the list must be a non-empty, non-whitespace string.'
        );
      }
      tokens.push(item.trim());
    }
    return tokens;
  }

  throw new TypeError(
    'AccessLens: Expected a valid permission token string or an array of strings.'
  );
}

const FORBIDDEN_ROLE_KEYS = new Set<string>(['__proto__', 'constructor', 'prototype']);

/**
 * Validates and extracts normalized role names from external input.
 * Throws a TypeError if any role name is non-string, empty, whitespace-only, or reserved.
 */
function extractValidRoles(input: unknown): string[] {
  const validateRole = (item: unknown): string => {
    if (typeof item !== 'string' || item.trim().length === 0) {
      throw new TypeError(
        'AccessLens: Role name must be a non-empty, non-whitespace string.'
      );
    }
    const trimmed = item.trim();
    if (FORBIDDEN_ROLE_KEYS.has(trimmed)) {
      throw new TypeError(
        `AccessLens: Role name '${trimmed}' is a reserved property name and is not permitted.`
      );
    }
    return trimmed;
  };

  if (typeof input === 'string') {
    return [validateRole(input)];
  }

  if (Array.isArray(input)) {
    return input.map(validateRole);
  }

  throw new TypeError(
    'AccessLens: Expected a valid role name string or an array of strings.'
  );
}

/**
 * Builds a prototype-safe, fail-closed Map from configured `roleMap`.
 * Any invalid role-map configuration fails closed to an empty Map.
 */
function buildSafeRoleMap(
  roleMap: unknown
): ReadonlyMap<string, readonly PermissionToken[]> {
  if (roleMap === undefined) {
    return new Map<string, readonly PermissionToken[]>();
  }

  const validation = validateRolePermissionMap(roleMap);
  if (!validation.valid) {
    return new Map<string, readonly PermissionToken[]>();
  }

  const map = new Map<string, readonly PermissionToken[]>();
  for (const [roleName, permissions] of Object.entries(validation.normalizedRoles)) {
    map.set(roleName, permissions);
  }
  return map;
}

/**
 * In-memory reactive permission store backed by Angular Signals.
 *
 * Provides atomic, validated mutations (set, grant, revoke, clear) and
 * exposes an immutable, read-only Signal snapshot of currently held permissions.
 */
@Injectable({
  providedIn: 'root',
})
export class PermissionStore {
  private readonly roleMapLookup: ReadonlyMap<string, readonly PermissionToken[]> =
    buildSafeRoleMap(inject(ACCESS_LENS_CONFIG).roleMap);

  /**
   * Internal private writable signal holding directly assigned permission tokens.
   */
  private readonly _directPermissions = signal<ReadonlySet<PermissionToken>>(
    new ImmutablePermissionSet([])
  );

  /**
   * Internal private writable signal holding active role names.
   */
  private readonly _roles = signal<ReadonlySet<string>>(new ImmutablePermissionSet([]));

  /**
   * Read-only reactive Signal exposing active role names.
   */
  public readonly roles: Signal<ReadonlySet<string>> = this._roles.asReadonly();

  /**
   * Read-only reactive Signal exposing effective held permissions
   * (union of directly assigned permissions and role-resolved permissions).
   * Emits a new immutable snapshot whenever permissions or roles change.
   */
  public readonly permissions: Signal<ReadonlySet<PermissionToken>> = computed(() => {
    const direct = this._directPermissions();
    const activeRoles = this._roles();

    if (activeRoles.size === 0) {
      return direct;
    }

    const effective = new Set<PermissionToken>(direct);
    for (const role of activeRoles) {
      const mapped = this.roleMapLookup.get(role);
      if (mapped) {
        for (const token of mapped) {
          effective.add(token);
        }
      }
    }
    return new ImmutablePermissionSet(effective);
  });

  /**
   * Replaces directly assigned permissions with the provided tokens.
   * If input is an empty array, all directly assigned permissions are removed.
   * If any token is invalid, the operation is rejected and an error is thrown.
   *
   * @param permissions A single permission token string or an array of tokens.
   */
  public set(permissions: PermissionToken | readonly PermissionToken[]): void {
    if (permissions === null || permissions === undefined) {
      throw new TypeError(
        'AccessLens: Permissions to set cannot be null or undefined.'
      );
    }

    const tokens = extractValidTokens(permissions);
    this._directPermissions.set(new ImmutablePermissionSet(tokens));
  }

  /**
   * Grants one or more direct permission tokens.
   * If any token is invalid, no permissions are granted and an error is thrown.
   *
   * @param permission A single permission token string or an array of tokens.
   */
  public grant(permission: PermissionToken | readonly PermissionToken[]): void {
    const tokensToAdd = extractValidTokens(permission);
    const currentTokens = Array.from(this._directPermissions());
    const updatedTokens = new Set([...currentTokens, ...tokensToAdd]);
    this._directPermissions.set(new ImmutablePermissionSet(updatedTokens));
  }

  /**
   * Revokes one or more directly assigned permission tokens.
   * Role-derived permissions are controlled via `revokeRole()`, `setRoles()`, or `clear()`.
   * If any token is invalid, an error is thrown.
   *
   * @param permission A single permission token string or an array of tokens.
   */
  public revoke(permission: PermissionToken | readonly PermissionToken[]): void {
    const tokensToRemove = new Set(extractValidTokens(permission));
    const currentTokens = Array.from(this._directPermissions());
    const remainingTokens = currentTokens.filter((token) => !tokensToRemove.has(token));
    this._directPermissions.set(new ImmutablePermissionSet(remainingTokens));
  }

  /**
   * Replaces active roles with the supplied role names and recomputes effective permissions.
   * Unknown roles fail closed (contribute zero permissions).
   *
   * @param roles A single role name or an array of role names.
   */
  public setRoles(roles: string | readonly string[]): void {
    if (roles === null || roles === undefined) {
      throw new TypeError('AccessLens: Roles to set cannot be null or undefined.');
    }

    const normalized = extractValidRoles(roles);
    this._roles.set(new ImmutablePermissionSet(normalized));
  }

  /**
   * Grants one or more role names and recomputes effective permissions.
   * Unknown roles fail closed (contribute zero permissions).
   *
   * @param role A single role name or an array of role names.
   */
  public grantRole(role: string | readonly string[]): void {
    const rolesToAdd = extractValidRoles(role);
    const updatedRoles = new Set([...this._roles(), ...rolesToAdd]);
    this._roles.set(new ImmutablePermissionSet(updatedRoles));
  }

  /**
   * Revokes one or more role names and recomputes effective permissions.
   *
   * @param role A single role name or an array of role names.
   */
  public revokeRole(role: string | readonly string[]): void {
    const rolesToRemove = new Set(extractValidRoles(role));
    const remainingRoles = Array.from(this._roles()).filter(
      (existing) => !rolesToRemove.has(existing)
    );
    this._roles.set(new ImmutablePermissionSet(remainingRoles));
  }

  /**
   * Clears all active roles while preserving directly assigned permissions.
   */
  public clearRoles(): void {
    this._roles.set(new ImmutablePermissionSet([]));
  }

  /**
   * Clears all held permissions and active roles.
   * Typically called on user logout or session expiration.
   */
  public clear(): void {
    this._directPermissions.set(new ImmutablePermissionSet([]));
    this._roles.set(new ImmutablePermissionSet([]));
  }

  /**
   * Evaluates a permission check against the currently held permissions
   * using the pure Central Evaluator.
   *
   * @param checkConfig The permission check configuration to evaluate.
   * @returns Structured evaluation result.
   */
  public check(checkConfig: PermissionCheck): EvaluationResult {
    return evaluatePermissionCheck(this.permissions(), checkConfig);
  }

  /**
   * Convenience helper to check if a single permission is currently held.
   *
   * @param permission The permission token to verify.
   * @returns True if held, false otherwise.
   */
  public has(permission: PermissionToken): boolean {
    if (!isValidPermissionToken(permission)) {
      return false;
    }
    return this.permissions().has(permission.trim());
  }
}
