import {
  evaluatePermissionCheck,
  isValidPermissionToken,
  PermissionCheck,
  PermissionToken,
} from 'accesslens';
import type {
  BuiltInMaskStrategy,
  FieldAccessResult,
  FieldAccessRule,
  FieldPermissionRequirement,
  HeldPermissionsInput,
} from './masking-types';

const DEFAULT_MASK_CHAR = '•';

const HIDDEN_RESULT: FieldAccessResult = Object.freeze({
  state: 'hidden',
  displayValue: '',
});

const BUILT_IN_STRATEGIES = new Set<BuiltInMaskStrategy>(['full', 'email', 'last4']);

function isIterableWithHas(value: unknown): value is Iterable<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'has' in value &&
    typeof (value as { has: unknown }).has === 'function' &&
    typeof (value as { [Symbol.iterator]?: unknown })[Symbol.iterator] === 'function'
  );
}

/**
 * Creates a fresh local Set of valid permission tokens from caller input
 * so caller-side mutations or non-standard iterables cannot affect evaluation.
 */
function snapshotHeldPermissions(heldPermissions: unknown): ReadonlySet<PermissionToken> {
  if (Array.isArray(heldPermissions)) {
    const tokens = new Set<PermissionToken>();
    for (const item of heldPermissions) {
      if (isValidPermissionToken(item)) {
        tokens.add(item.trim());
      }
    }
    return tokens;
  }

  if (isIterableWithHas(heldPermissions)) {
    const tokens = new Set<PermissionToken>();
    for (const item of heldPermissions) {
      if (isValidPermissionToken(item)) {
        tokens.add(item.trim());
      }
    }
    return tokens;
  }

  return new Set<PermissionToken>();
}

/**
 * Normalizes a field permission requirement into a `PermissionCheck` for `evaluatePermissionCheck`.
 * Returns `null` when the requirement is malformed.
 */
function toPermissionCheck(requirement: FieldPermissionRequirement): PermissionCheck | unknown {
  if (typeof requirement === 'string' || Array.isArray(requirement)) {
    return {
      permissions: requirement,
      strategy: 'all',
    };
  }
  return requirement;
}

/**
 * Formats a supported primitive value into plain text.
 * Returns `null` for unsupported types (objects, arrays, functions, symbols, NaN, Infinity, invalid Dates).
 */
function formatSupportedValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : null;
  }

  if (typeof value === 'boolean') {
    return String(value);
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }

  return null;
}

/**
 * Resolves a safe single-code-point mask character, defaulting to `'•'`.
 */
function resolveMaskChar(maskChar: unknown): string {
  if (typeof maskChar !== 'string' || maskChar.trim().length === 0) {
    return DEFAULT_MASK_CHAR;
  }
  const points = Array.from(maskChar);
  return points.length === 1 ? points[0] : DEFAULT_MASK_CHAR;
}

function applyFullMask(text: string, maskChar: string): string {
  const points = Array.from(text);
  return points.length === 0 ? '' : maskChar.repeat(points.length);
}

function applyLast4Mask(text: string, maskChar: string): string {
  const points = Array.from(text);
  if (points.length === 0) {
    return '';
  }
  if (points.length <= 4) {
    return maskChar.repeat(points.length);
  }
  return `${maskChar.repeat(points.length - 4)}${points.slice(-4).join('')}`;
}

function applyEmailMask(text: string, maskChar: string): string {
  const points = Array.from(text);
  if (points.length === 0) {
    return '';
  }

  const atIndex = text.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === text.length - 1) {
    return maskChar.repeat(points.length);
  }

  const local = text.slice(0, atIndex);
  const domain = text.slice(atIndex + 1);
  const localPoints = Array.from(local);

  if (localPoints.length <= 1) {
    return `${maskChar.repeat(localPoints.length)}@${domain}`;
  }

  return `${localPoints[0]}${maskChar.repeat(localPoints.length - 1)}@${domain}`;
}

function applyBuiltInStrategy(
  text: string,
  strategy: BuiltInMaskStrategy,
  maskChar: string
): string {
  switch (strategy) {
    case 'full':
      return applyFullMask(text, maskChar);
    case 'last4':
      return applyLast4Mask(text, maskChar);
    case 'email':
      return applyEmailMask(text, maskChar);
  }
}

/**
 * Pure, fail-closed field-level display evaluator.
 *
 * Evaluates display eligibility (`when`), reveal permission (`full`), and masking permission
 * (`masked` + `strategy`) exclusively through `evaluatePermissionCheck`, returning a frozen
 * `FieldAccessResult` with plain-text `displayValue`.
 *
 * SECURITY NOTICE:
 * Frontend data masking is strictly a UI/UX presentation control and NOT a security boundary.
 * Backend APIs must independently authorize and redact restricted fields before transmission.
 */
export function evaluateFieldAccess<TContext = unknown, TValue = unknown>(
  heldPermissions: HeldPermissionsInput,
  value: TValue,
  rule: FieldAccessRule<TContext, TValue> | null | undefined,
  context?: TContext
): FieldAccessResult {
  if (typeof rule !== 'object' || rule === null || Array.isArray(rule)) {
    return HIDDEN_RESULT;
  }

  if (rule.full === undefined && rule.masked === undefined) {
    return HIDDEN_RESULT;
  }

  const formatted = formatSupportedValue(value);
  if (formatted === null) {
    return HIDDEN_RESULT;
  }

  if ('when' in rule && rule.when !== undefined) {
    if (typeof rule.when !== 'function') {
      return HIDDEN_RESULT;
    }
    try {
      if (rule.when(context) !== true) {
        return HIDDEN_RESULT;
      }
    } catch {
      return HIDDEN_RESULT;
    }
  }

  const heldSet = snapshotHeldPermissions(heldPermissions);

  if (rule.full !== undefined) {
    const fullCheck = evaluatePermissionCheck(heldSet, toPermissionCheck(rule.full));
    if (fullCheck.granted) {
      return Object.freeze({
        state: 'full',
        displayValue: formatted,
      });
    }
  }

  if (rule.masked !== undefined) {
    const maskedCheck = evaluatePermissionCheck(heldSet, toPermissionCheck(rule.masked));
    if (maskedCheck.granted) {
      const strategy = rule.strategy === undefined ? 'full' : rule.strategy;

      if (typeof strategy === 'function') {
        try {
          const customOutput = strategy(value);
          if (typeof customOutput !== 'string') {
            return HIDDEN_RESULT;
          }
          return Object.freeze({
            state: 'masked',
            displayValue: customOutput,
          });
        } catch {
          return HIDDEN_RESULT;
        }
      }

      if (typeof strategy !== 'string' || !BUILT_IN_STRATEGIES.has(strategy)) {
        return HIDDEN_RESULT;
      }

      const maskChar = resolveMaskChar(rule.maskChar);
      return Object.freeze({
        state: 'masked',
        displayValue: applyBuiltInStrategy(formatted, strategy, maskChar),
      });
    }
  }

  return HIDDEN_RESULT;
}
