import { Injectable, signal, Signal } from '@angular/core';
import { evaluatePermissionCheck } from '../evaluator/permission-evaluator';
import {
  EvaluationResult,
  isValidPermissionToken,
  PermissionToken,
} from '../types/permission-types';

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
  /**
   * Internal private writable signal holding the encapsulated Set of permission tokens.
   */
  private readonly _permissions = signal<ReadonlySet<PermissionToken>>(
    new ImmutablePermissionSet([])
  );

  /**
   * Read-only reactive Signal exposing held permissions.
   * Emits a new immutable snapshot whenever permissions change.
   */
  public readonly permissions: Signal<ReadonlySet<PermissionToken>> =
    this._permissions.asReadonly();

  /**
   * Replaces the entire permission set with the provided tokens.
   * If input is an empty array or empty iterable, all permissions are removed.
   * If any token is invalid, the operation is rejected and an error is thrown.
   *
   * @param permissions A single permission token string or an array of tokens.
   */
  public set(permissions: unknown): void {
    if (permissions === null || permissions === undefined) {
      throw new TypeError(
        'AccessLens: Permissions to set cannot be null or undefined.'
      );
    }

    const tokens = extractValidTokens(permissions);
    this._permissions.set(new ImmutablePermissionSet(tokens));
  }

  /**
   * Grants one or more permission tokens.
   * If any token is invalid, no permissions are granted and an error is thrown.
   *
   * @param permission A single permission token string or an array of tokens.
   */
  public grant(permission: unknown): void {
    const tokensToAdd = extractValidTokens(permission);
    const currentTokens = Array.from(this._permissions());
    const updatedTokens = new Set([...currentTokens, ...tokensToAdd]);
    this._permissions.set(new ImmutablePermissionSet(updatedTokens));
  }

  /**
   * Revokes one or more permission tokens.
   * If any token is invalid, an error is thrown.
   *
   * @param permission A single permission token string or an array of tokens.
   */
  public revoke(permission: unknown): void {
    const tokensToRemove = new Set(extractValidTokens(permission));
    const currentTokens = Array.from(this._permissions());
    const remainingTokens = currentTokens.filter((token) => !tokensToRemove.has(token));
    this._permissions.set(new ImmutablePermissionSet(remainingTokens));
  }

  /**
   * Clears all held permissions.
   * Typically called on user logout or session expiration.
   */
  public clear(): void {
    this._permissions.set(new ImmutablePermissionSet([]));
  }

  /**
   * Evaluates a permission check against the currently held permissions
   * using the pure Central Evaluator.
   *
   * @param checkConfig The permission check configuration to evaluate.
   * @returns Structured evaluation result.
   */
  public check(checkConfig: unknown): EvaluationResult {
    return evaluatePermissionCheck(this._permissions(), checkConfig);
  }

  /**
   * Convenience helper to check if a single permission is currently held.
   *
   * @param permission The permission token to verify.
   * @returns True if held, false otherwise.
   */
  public has(permission: unknown): boolean {
    if (!isValidPermissionToken(permission)) {
      return false;
    }
    return this._permissions().has(permission.trim());
  }
}
