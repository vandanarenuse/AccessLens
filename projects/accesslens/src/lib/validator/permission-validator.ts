import {
  isValidPermissionStrategy,
  isValidPermissionToken,
  PermissionCheck,
  PermissionStrategy,
  PermissionToken,
} from '../types/permission-types';

/**
 * Diagnostic validation issue reported by validatePermissionConfiguration.
 */
export interface ConfigurationValidationIssue {
  readonly code:
    | 'INVALID_CONFIG_OBJECT'
    | 'MISSING_PERMISSIONS_FIELD'
    | 'INVALID_PERMISSIONS_TYPE'
    | 'EMPTY_PERMISSIONS_ARRAY'
    | 'EMPTY_TOKEN'
    | 'WHITESPACE_TOKEN'
    | 'NON_STRING_TOKEN'
    | 'DUPLICATE_TOKEN'
    | 'INVALID_STRATEGY';
  readonly message: string;
  readonly token?: string;
}

/**
 * Strongly typed outcome of a permission configuration validation check.
 */
export interface ConfigurationValidationResult {
  /**
   * True if the configuration contains zero errors and is safe for runtime evaluation.
   */
  readonly valid: boolean;

  /**
   * Errors that prevent the check from executing successfully (would fail closed at runtime).
   */
  readonly errors: readonly ConfigurationValidationIssue[];

  /**
   * Warnings identifying non-fatal code quality or maintenance concerns (e.g. redundant duplicate tokens).
   */
  readonly warnings: readonly ConfigurationValidationIssue[];

  /**
   * The resolved strategy (defaults to 'all' if valid and unspecified).
   */
  readonly strategy?: PermissionStrategy;

  /**
   * Normalized, deduplicated tokens if valid.
   */
  readonly normalizedTokens: readonly PermissionToken[];
}

/**
 * Validates a permission configuration object against AccessLens standards.
 *
 * Helps developers catch typos, whitespace tokens, empty arrays, duplicate tokens,
 * and invalid strategies before deployment or during test assertions.
 *
 * @param config The permission check configuration or route permission config to validate.
 * @returns Structured validation outcome with errors and warnings.
 */
export function validatePermissionConfiguration(config: unknown): ConfigurationValidationResult {
  const errors: ConfigurationValidationIssue[] = [];
  const warnings: ConfigurationValidationIssue[] = [];

  // 1. Check object structure
  if (typeof config !== 'object' || config === null) {
    return {
      valid: false,
      errors: [
        {
          code: 'INVALID_CONFIG_OBJECT',
          message: 'Permission configuration must be a non-null object.',
        },
      ],
      warnings: [],
      normalizedTokens: [],
    };
  }

  const raw = config as Record<string, unknown>;

  // 2. Validate strategy
  let resolvedStrategy: PermissionStrategy | undefined = undefined;
  if ('strategy' in raw && raw['strategy'] !== undefined) {
    if (isValidPermissionStrategy(raw['strategy'])) {
      resolvedStrategy = raw['strategy'];
    } else {
      errors.push({
        code: 'INVALID_STRATEGY',
        message: `Strategy '${String(raw['strategy'])}' is invalid. Must be 'all' or 'any'.`,
      });
    }
  } else {
    resolvedStrategy = 'all';
  }

  // 3. Validate permissions field
  if (!('permissions' in raw) || raw['permissions'] === undefined || raw['permissions'] === null) {
    errors.push({
      code: 'MISSING_PERMISSIONS_FIELD',
      message: "Configuration object is missing required 'permissions' field.",
    });
    return {
      valid: false,
      errors,
      warnings,
      strategy: resolvedStrategy,
      normalizedTokens: [],
    };
  }

  const rawPermissions = raw['permissions'];
  let candidates: unknown[] = [];

  if (typeof rawPermissions === 'string') {
    candidates = [rawPermissions];
  } else if (Array.isArray(rawPermissions)) {
    candidates = rawPermissions;
  } else {
    errors.push({
      code: 'INVALID_PERMISSIONS_TYPE',
      message: "'permissions' must be a non-empty string or an array of strings.",
    });
    return {
      valid: false,
      errors,
      warnings,
      strategy: resolvedStrategy,
      normalizedTokens: [],
    };
  }

  if (candidates.length === 0) {
    errors.push({
      code: 'EMPTY_PERMISSIONS_ARRAY',
      message: 'Requested permissions array is empty.',
    });
    return {
      valid: false,
      errors,
      warnings,
      strategy: resolvedStrategy,
      normalizedTokens: [],
    };
  }

  // 4. Validate individual tokens
  const seenTokens = new Set<string>();
  const normalizedTokens: PermissionToken[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];

    if (typeof candidate !== 'string') {
      errors.push({
        code: 'NON_STRING_TOKEN',
        message: `Permission token at index ${i} is not a string.`,
      });
      continue;
    }

    if (candidate.length === 0) {
      errors.push({
        code: 'EMPTY_TOKEN',
        message: `Permission token at index ${i} is an empty string.`,
      });
      continue;
    }

    if (candidate.trim().length === 0) {
      errors.push({
        code: 'WHITESPACE_TOKEN',
        message: `Permission token at index ${i} contains only whitespace.`,
      });
      continue;
    }

    const trimmed = candidate.trim();
    if (seenTokens.has(trimmed)) {
      warnings.push({
        code: 'DUPLICATE_TOKEN',
        message: `Duplicate permission token '${trimmed}' at index ${i}.`,
        token: trimmed,
      });
    } else {
      seenTokens.add(trimmed);
      normalizedTokens.push(trimmed);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    strategy: resolvedStrategy,
    normalizedTokens,
  };
}
