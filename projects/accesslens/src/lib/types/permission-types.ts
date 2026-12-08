/**
 * Public types and contracts for AccessLens permission management.
 */

/**
 * A permission token is a non-empty, non-whitespace string identifier.
 * Example: 'reports:view', 'users:manage', 'billing:export'
 */
export type PermissionToken = string;

/**
 * Strategy used when evaluating multi-permission checks.
 * - 'all': Access is granted if and only if EVERY requested permission is held.
 * - 'any': Access is granted if AT LEAST ONE requested permission is held.
 */
export type PermissionStrategy = 'any' | 'all';

/**
 * Stable reason codes for structured evaluation explanations.
 * These codes allow diagnostic logging without leaking sensitive permission values.
 */
export type EvaluationReasonCode =
  | 'ACCESS_GRANTED'
  | 'EMPTY_REQUESTED_PERMISSIONS'
  | 'INVALID_TOKEN'
  | 'INVALID_STRATEGY'
  | 'MALFORMED_CHECK'
  | 'MISSING_PERMISSIONS';

/**
 * Configuration for a permission check operation.
 */
export interface PermissionCheck {
  /**
   * One or more permission tokens to check.
   */
  readonly permissions: PermissionToken | readonly PermissionToken[];

  /**
   * The evaluation strategy. Defaults to 'all' if omitted (fail-closed).
   */
  readonly strategy?: PermissionStrategy;
}

/**
 * The structured result of a permission evaluation.
 */
export interface EvaluationResult {
  /**
   * Whether access is granted (true) or denied (false).
   */
  readonly granted: boolean;

  /**
   * The strategy utilized for the evaluation.
   */
  readonly strategy: PermissionStrategy;

  /**
   * A stable, high-level reason code explaining the outcome.
   */
  readonly reasonCode: EvaluationReasonCode;

  /**
   * The list of requested permissions that were matched (held).
   * Preserves original request order without duplicates. Empty array on invalid input.
   */
  readonly matched: readonly PermissionToken[];

  /**
   * The list of requested permissions that were not held.
   * If access was granted under 'all' or input was invalid, this is an empty array.
   */
  readonly missing: readonly PermissionToken[];

  /**
   * Safe, human-readable description of the decision.
   */
  readonly reason: string;
}

/**
 * Runtime type guard verifying if a value is a valid, non-empty PermissionToken.
 * Returns false for null, undefined, empty strings, whitespace-only strings, and non-strings.
 */
export function isValidPermissionToken(value: unknown): value is PermissionToken {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Runtime type guard verifying if a value is a valid PermissionStrategy.
 */
export function isValidPermissionStrategy(value: unknown): value is PermissionStrategy {
  return value === 'any' || value === 'all';
}

