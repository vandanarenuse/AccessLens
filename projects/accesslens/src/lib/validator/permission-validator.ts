import {
  isValidPermissionStrategy,
  PermissionStrategy,
  PermissionToken,
} from '../types/permission-types';

/**
 * Severity level of a configuration validation issue.
 */
export type ValidationSeverity = 'error' | 'warning';

/**
 * Diagnostic validation issue reported by AccessLens validators.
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
    | 'INVALID_STRATEGY'
    | 'UNKNOWN_PERMISSION'
    | 'INVALID_ROLE_PERMISSION_MAP'
    | 'EMPTY_ROLE_PERMISSION_MAP'
    | 'INVALID_ROLE_NAME'
    | 'EMPTY_ROLE_PERMISSIONS'
    | 'INVALID_PERMISSION_TOKEN'
    | 'DUPLICATE_PERMISSION';
  readonly severity: ValidationSeverity;
  readonly message: string;
  readonly path?: string;
  readonly token?: string;
}

/**
 * Optional configuration settings for `validatePermissionConfiguration`.
 */
export interface PermissionValidationOptions {
  /**
   * Optional catalog of valid permission tokens. When provided, any permission
   * not present in this catalog is reported as an `UNKNOWN_PERMISSION` error.
   */
  readonly knownPermissions?: readonly PermissionToken[];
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
 * Mapping of role identifiers to their assigned permission tokens.
 */
export type RolePermissionMap = Readonly<Record<string, readonly PermissionToken[]>>;

/**
 * Strongly typed outcome of `validateRolePermissionMap`.
 */
export interface RolePermissionValidationResult {
  /**
   * True if the role-permission map contains zero errors.
   */
  readonly valid: boolean;

  /**
   * Errors indicating malformed role maps, invalid role names, invalid tokens, or unknown permissions.
   */
  readonly errors: readonly ConfigurationValidationIssue[];

  /**
   * Warnings indicating potentially unintended setups (e.g. empty role permissions or duplicate tokens).
   */
  readonly warnings: readonly ConfigurationValidationIssue[];

  /**
   * Number of role entries inspected.
   */
  readonly roleCount: number;

  /**
   * Normalized, deduplicated role-to-permission mapping for valid entries.
   */
  readonly normalizedRoles: RolePermissionMap;
}

const FORBIDDEN_ROLE_NAMES: ReadonlySet<string> = new Set([
  '__proto__',
  'constructor',
  'prototype',
]);

/**
 * Builds a normalized lookup Set from an optional known-permission catalog without mutating input.
 */
function buildKnownPermissionSet(
  knownPermissions?: readonly PermissionToken[]
): ReadonlySet<PermissionToken> | undefined {
  if (knownPermissions === undefined) {
    return undefined;
  }

  const set = new Set<PermissionToken>();
  if (Array.isArray(knownPermissions)) {
    for (const token of knownPermissions) {
      if (typeof token === 'string' && token.trim().length > 0) {
        set.add(token.trim());
      }
    }
  }
  return set;
}

/**
 * Validates a permission configuration object against AccessLens standards.
 *
 * Helps developers catch typos, whitespace tokens, empty arrays, duplicate tokens,
 * unknown permission references, and invalid strategies before deployment or during test assertions.
 *
 * @param config The permission check configuration or route permission config to validate.
 * @param options Optional validation settings such as a `knownPermissions` catalog.
 * @returns Structured validation outcome with errors and warnings.
 */
export function validatePermissionConfiguration(
  config: unknown,
  options?: PermissionValidationOptions
): ConfigurationValidationResult {
  const errors: ConfigurationValidationIssue[] = [];
  const warnings: ConfigurationValidationIssue[] = [];
  const knownSet = buildKnownPermissionSet(options?.knownPermissions);

  // 1. Check object structure
  if (typeof config !== 'object' || config === null || Array.isArray(config)) {
    return {
      valid: false,
      errors: [
        {
          code: 'INVALID_CONFIG_OBJECT',
          severity: 'error',
          path: 'config',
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
        severity: 'error',
        path: 'strategy',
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
      severity: 'error',
      path: 'permissions',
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
  const isSingleString = typeof rawPermissions === 'string';
  let candidates: unknown[] = [];

  if (isSingleString) {
    candidates = [rawPermissions];
  } else if (Array.isArray(rawPermissions)) {
    candidates = rawPermissions;
  } else {
    errors.push({
      code: 'INVALID_PERMISSIONS_TYPE',
      severity: 'error',
      path: 'permissions',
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
      severity: 'error',
      path: 'permissions',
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
    const tokenPath = isSingleString ? 'permissions' : `permissions[${i}]`;

    if (typeof candidate !== 'string') {
      errors.push({
        code: 'NON_STRING_TOKEN',
        severity: 'error',
        path: tokenPath,
        message: `Permission token at index ${i} is not a string.`,
      });
      continue;
    }

    if (candidate.length === 0) {
      errors.push({
        code: 'EMPTY_TOKEN',
        severity: 'error',
        path: tokenPath,
        message: `Permission token at index ${i} is an empty string.`,
      });
      continue;
    }

    if (candidate.trim().length === 0) {
      errors.push({
        code: 'WHITESPACE_TOKEN',
        severity: 'error',
        path: tokenPath,
        message: `Permission token at index ${i} contains only whitespace.`,
      });
      continue;
    }

    const trimmed = candidate.trim();
    if (seenTokens.has(trimmed)) {
      warnings.push({
        code: 'DUPLICATE_TOKEN',
        severity: 'warning',
        path: tokenPath,
        message: `Duplicate permission token '${trimmed}' at index ${i}.`,
        token: trimmed,
      });
    } else {
      seenTokens.add(trimmed);
      if (knownSet !== undefined && !knownSet.has(trimmed)) {
        errors.push({
          code: 'UNKNOWN_PERMISSION',
          severity: 'error',
          path: tokenPath,
          message: `Unknown permission token '${trimmed}' is not present in knownPermissions catalog.`,
          token: trimmed,
        });
      } else {
        normalizedTokens.push(trimmed);
      }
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

/**
 * Validates a role-to-permission mapping object against AccessLens standards.
 *
 * Does not mutate the supplied role map or catalog, and never grants or modifies
 * runtime permissions.
 *
 * @param roleMap Object mapping role names to arrays of permission tokens.
 * @param knownPermissions Optional catalog of valid permission tokens.
 * @returns Structured validation outcome with errors, warnings, and normalized valid roles.
 */
export function validateRolePermissionMap(
  roleMap: unknown,
  knownPermissions?: readonly PermissionToken[]
): RolePermissionValidationResult {
  const errors: ConfigurationValidationIssue[] = [];
  const warnings: ConfigurationValidationIssue[] = [];
  const knownSet = buildKnownPermissionSet(knownPermissions);

  if (typeof roleMap !== 'object' || roleMap === null || Array.isArray(roleMap)) {
    return {
      valid: false,
      errors: [
        {
          code: 'INVALID_ROLE_PERMISSION_MAP',
          severity: 'error',
          path: 'roleMap',
          message: 'Role-permission map must be a non-null plain object.',
        },
      ],
      warnings: [],
      roleCount: 0,
      normalizedRoles: Object.freeze({}),
    };
  }

  const entries = Object.entries(roleMap as Record<string, unknown>);
  const normalizedRoles: Record<string, readonly PermissionToken[]> = {};

  if (entries.length === 0) {
    warnings.push({
      code: 'EMPTY_ROLE_PERMISSION_MAP',
      severity: 'warning',
      path: 'roleMap',
      message: 'Role-permission map defines zero roles.',
    });
  }

  for (const [roleName, rawPerms] of entries) {
    const trimmedRole = roleName.trim();
    if (trimmedRole.length === 0 || FORBIDDEN_ROLE_NAMES.has(trimmedRole)) {
      errors.push({
        code: 'INVALID_ROLE_NAME',
        severity: 'error',
        path: 'roleMap',
        message:
          trimmedRole.length === 0
            ? 'Role name must be a non-empty, non-whitespace string.'
            : `Role name '${trimmedRole}' is a reserved property name and is not permitted.`,
      });
      continue;
    }

    if (!Array.isArray(rawPerms)) {
      errors.push({
        code: 'INVALID_ROLE_PERMISSION_MAP',
        severity: 'error',
        path: trimmedRole,
        message: `Permissions for role '${trimmedRole}' must be an array of strings.`,
      });
      continue;
    }

    if (rawPerms.length === 0) {
      warnings.push({
        code: 'EMPTY_ROLE_PERMISSIONS',
        severity: 'warning',
        path: trimmedRole,
        message: `Role '${trimmedRole}' defines an empty permission array.`,
      });
      normalizedRoles[trimmedRole] = Object.freeze([]);
      continue;
    }

    const seenInRole = new Set<string>();
    const validRoleTokens: PermissionToken[] = [];
    let roleHasError = false;

    for (let i = 0; i < rawPerms.length; i++) {
      const candidate = rawPerms[i];
      const itemPath = `${trimmedRole}[${i}]`;

      if (typeof candidate !== 'string' || candidate.trim().length === 0) {
        roleHasError = true;
        errors.push({
          code: 'INVALID_PERMISSION_TOKEN',
          severity: 'error',
          path: itemPath,
          message: `Invalid permission token at '${itemPath}' for role '${trimmedRole}'.`,
        });
        continue;
      }

      const trimmedToken = candidate.trim();
      if (seenInRole.has(trimmedToken)) {
        warnings.push({
          code: 'DUPLICATE_PERMISSION',
          severity: 'warning',
          path: itemPath,
          message: `Duplicate permission '${trimmedToken}' in role '${trimmedRole}'.`,
          token: trimmedToken,
        });
      } else {
        seenInRole.add(trimmedToken);
        if (knownSet !== undefined && !knownSet.has(trimmedToken)) {
          roleHasError = true;
          errors.push({
            code: 'UNKNOWN_PERMISSION',
            severity: 'error',
            path: itemPath,
            message: `Unknown permission '${trimmedToken}' in role '${trimmedRole}' is not in knownPermissions catalog.`,
            token: trimmedToken,
          });
        } else {
          validRoleTokens.push(trimmedToken);
        }
      }
    }

    if (!roleHasError) {
      normalizedRoles[trimmedRole] = Object.freeze(validRoleTokens);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    roleCount: entries.length,
    normalizedRoles: Object.freeze(normalizedRoles),
  };
}
