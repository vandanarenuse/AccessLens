import {
  EvaluationReasonCode,
  EvaluationResult,
  isValidPermissionStrategy,
  isValidPermissionToken,
  PermissionCheck,
  PermissionStrategy,
  PermissionToken,
} from '../types/permission-types';

/**
 * Type guard verifying if an object satisfies the ReadonlySet interface.
 */
function isReadonlySet(value: unknown): value is ReadonlySet<PermissionToken> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'has' in value &&
    typeof (value as { has: unknown }).has === 'function' &&
    'size' in value &&
    typeof (value as { size: unknown }).size === 'number'
  );
}

/**
 * Normalizes held permissions into a safe, immutable Set or ReadonlySet.
 * If input is null, undefined, or malformed, returns an empty Set (fail-closed).
 */
function normalizeHeldPermissions(held: unknown): ReadonlySet<PermissionToken> {
  if (isReadonlySet(held)) {
    return held;
  }

  if (Array.isArray(held)) {
    const validTokens: PermissionToken[] = [];
    for (const item of held) {
      if (isValidPermissionToken(item)) {
        validTokens.push(item.trim());
      }
    }
    return new Set(validTokens);
  }

  return new Set();
}

/**
 * Pure, deterministic permission evaluator.
 *
 * Evaluates whether the held permissions satisfy the specified permission check configuration.
 * Adheres strictly to a fail-closed model: any invalid token, unsupported strategy, or malformed
 * input returns an immediate denial with an explanatory reason code.
 *
 * @param heldPermissions The set of currently held permission tokens.
 * @param checkConfig The requested permission check configuration.
 * @returns A structured EvaluationResult with decision, strategy, reason code, and missing tokens.
 */
export function evaluatePermissionCheck(
  heldPermissions: ReadonlySet<PermissionToken> | unknown,
  checkConfig: unknown
): EvaluationResult {
  const heldSet = normalizeHeldPermissions(heldPermissions);

  // 1. Validate checkConfig object structure
  if (typeof checkConfig !== 'object' || checkConfig === null) {
    return {
      granted: false,
      strategy: 'all',
      reasonCode: 'MALFORMED_CHECK',
      missing: [],
      reason: 'Permission check configuration must be a non-null object.',
    };
  }

  const rawConfig = checkConfig as Record<string, unknown>;

  // 2. Resolve and validate evaluation strategy (default is 'all')
  let resolvedStrategy: PermissionStrategy = 'all';
  if ('strategy' in rawConfig && rawConfig['strategy'] !== undefined) {
    if (isValidPermissionStrategy(rawConfig['strategy'])) {
      resolvedStrategy = rawConfig['strategy'];
    } else {
      return {
        granted: false,
        strategy: 'all',
        reasonCode: 'INVALID_STRATEGY',
        missing: [],
        reason: 'Specified permission evaluation strategy is invalid.',
      };
    }
  }

  // 3. Extract and validate the 'permissions' field
  if (!('permissions' in rawConfig) || rawConfig['permissions'] === undefined || rawConfig['permissions'] === null) {
    return {
      granted: false,
      strategy: resolvedStrategy,
      reasonCode: 'MALFORMED_CHECK',
      missing: [],
      reason: 'Requested permissions field is missing or null.',
    };
  }

  const rawPermissions = rawConfig['permissions'];
  let requestedCandidates: unknown[];

  if (typeof rawPermissions === 'string') {
    requestedCandidates = [rawPermissions];
  } else if (Array.isArray(rawPermissions)) {
    requestedCandidates = rawPermissions;
  } else {
    return {
      granted: false,
      strategy: resolvedStrategy,
      reasonCode: 'MALFORMED_CHECK',
      missing: [],
      reason: 'Requested permissions must be a non-empty string or an array of strings.',
    };
  }

  // 4. Validate non-empty candidates list
  if (requestedCandidates.length === 0) {
    return {
      granted: false,
      strategy: resolvedStrategy,
      reasonCode: 'EMPTY_REQUESTED_PERMISSIONS',
      missing: [],
      reason: 'Requested permissions list is empty.',
    };
  }

  // 5. Validate and normalize individual tokens
  const normalizedTokens: PermissionToken[] = [];
  for (const candidate of requestedCandidates) {
    if (!isValidPermissionToken(candidate)) {
      return {
        granted: false,
        strategy: resolvedStrategy,
        reasonCode: 'INVALID_TOKEN',
        missing: [],
        reason: 'One or more requested permission tokens are empty, whitespace-only, or invalid.',
      };
    }
    normalizedTokens.push(candidate.trim());
  }

  // Deduplicate requested tokens to avoid redundant evaluation
  const uniqueRequestedTokens = Array.from(new Set(normalizedTokens));

  // 6. Evaluate against held permissions
  const missingTokens = uniqueRequestedTokens.filter((token) => !heldSet.has(token));
  const heldMatches = uniqueRequestedTokens.filter((token) => heldSet.has(token));

  if (resolvedStrategy === 'all') {
    if (missingTokens.length === 0) {
      return {
        granted: true,
        strategy: 'all',
        reasonCode: 'ACCESS_GRANTED',
        missing: [],
        reason: 'All requested permissions are held.',
      };
    }
    return {
      granted: false,
      strategy: 'all',
      reasonCode: 'MISSING_PERMISSIONS',
      missing: missingTokens,
      reason: 'One or more required permissions are not held.',
    };
  }

  // Strategy is 'any'
  if (heldMatches.length > 0) {
    return {
      granted: true,
      strategy: 'any',
      reasonCode: 'ACCESS_GRANTED',
      missing: missingTokens,
      reason: 'At least one requested permission is held.',
    };
  }

  return {
    granted: false,
    strategy: 'any',
    reasonCode: 'MISSING_PERMISSIONS',
    missing: missingTokens,
    reason: 'None of the requested permissions are held.',
  };
}
