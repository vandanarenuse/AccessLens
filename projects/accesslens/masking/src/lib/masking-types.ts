import type { PermissionCheck, PermissionToken } from 'accesslens';

/**
 * Display state resolved for a protected field.
 *
 * - `'full'`: Original value is revealed.
 * - `'masked'`: Masked representation is displayed.
 * - `'hidden'`: Value is withheld (`''`).
 */
export type FieldDisplayState = 'full' | 'masked' | 'hidden';

/**
 * Built-in masking transformation strategies supported by `accesslens/masking`.
 */
export type BuiltInMaskStrategy = 'full' | 'email' | 'last4';

/**
 * Masking strategy applied when reveal permission is denied and masking permission is granted.
 */
export type MaskStrategy<TValue = unknown> =
  | BuiltInMaskStrategy
  | ((value: TValue) => string);

/**
 * Permission requirement accepted by field access rules.
 * Accepts a full `PermissionCheck` (`'all'` / `'any'`), a single token, or a token list (`'all'`).
 */
export type FieldPermissionRequirement =
  | PermissionCheck
  | PermissionToken
  | readonly PermissionToken[];

/**
 * Strongly typed held-permissions input accepted by `evaluateFieldAccess`.
 */
export type HeldPermissionsInput =
  | ReadonlySet<PermissionToken>
  | readonly PermissionToken[];

/**
 * Declarative field-level display authorization rule.
 */
export interface FieldAccessRule<TContext = unknown, TValue = unknown> {
  /**
   * Permission requirement granting `'full'` unmasked visibility.
   */
  readonly full?: FieldPermissionRequirement;

  /**
   * Permission requirement granting `'masked'` visibility when `full` is denied or omitted.
   */
  readonly masked?: FieldPermissionRequirement;

  /**
   * Masking transformation applied when `full` is denied and `masked` is granted.
   * Defaults to `'full'`.
   */
  readonly strategy?: MaskStrategy<TValue>;

  /**
   * Mask character used by built-in masking strategies. Defaults to `'•'`.
   */
  readonly maskChar?: string;

  /**
   * Pure display-eligibility predicate. When provided, must strictly return `true`
   * for the field to be eligible for `'full'` or `'masked'` display.
   */
  readonly when?: (context?: TContext) => boolean;
}

/**
 * Structured, immutable outcome of evaluating a field access rule.
 */
export interface FieldAccessResult {
  readonly state: FieldDisplayState;
  readonly displayValue: string;
}
