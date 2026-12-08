import { describe, expect, it } from 'vitest';
import {
  validatePermissionConfiguration,
  validateRolePermissionMap,
} from './permission-validator';

describe('validatePermissionConfiguration (Developer Diagnostics)', () => {
  it('returns valid=true for a valid single permission string', () => {
    const result = validatePermissionConfiguration({
      permissions: 'employees:view',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
    expect(result.strategy).toBe('all');
    expect(result.normalizedTokens).toEqual(['employees:view']);
  });

  it('returns valid=true for valid permission array with explicit strategy', () => {
    const result = validatePermissionConfiguration({
      permissions: ['reports:view', 'reports:export'],
      strategy: 'any',
    });

    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.strategy).toBe('any');
    expect(result.normalizedTokens).toEqual(['reports:view', 'reports:export']);
  });

  it('fails with INVALID_CONFIG_OBJECT when input is null, undefined, or primitive', () => {
    expect(validatePermissionConfiguration(null).valid).toBe(false);
    expect(validatePermissionConfiguration(null).errors[0].code).toBe('INVALID_CONFIG_OBJECT');

    expect(validatePermissionConfiguration('not-an-object').valid).toBe(false);
    expect(validatePermissionConfiguration(undefined).valid).toBe(false);
  });

  it('fails with MISSING_PERMISSIONS_FIELD when permissions property is absent or null', () => {
    const resNoField = validatePermissionConfiguration({ strategy: 'all' });
    expect(resNoField.valid).toBe(false);
    expect(resNoField.errors[0].code).toBe('MISSING_PERMISSIONS_FIELD');

    const resNullField = validatePermissionConfiguration({ permissions: null });
    expect(resNullField.valid).toBe(false);
    expect(resNullField.errors[0].code).toBe('MISSING_PERMISSIONS_FIELD');
  });

  it('fails with INVALID_PERMISSIONS_TYPE when permissions is a number or boolean', () => {
    const res = validatePermissionConfiguration({ permissions: 12345 });
    expect(res.valid).toBe(false);
    expect(res.errors[0].code).toBe('INVALID_PERMISSIONS_TYPE');
  });

  it('fails with EMPTY_PERMISSIONS_ARRAY when array is empty', () => {
    const res = validatePermissionConfiguration({ permissions: [] });
    expect(res.valid).toBe(false);
    expect(res.errors[0].code).toBe('EMPTY_PERMISSIONS_ARRAY');
  });

  it('fails with EMPTY_TOKEN or WHITESPACE_TOKEN when array contains invalid tokens', () => {
    const resEmpty = validatePermissionConfiguration({ permissions: ['valid:token', ''] });
    expect(resEmpty.valid).toBe(false);
    expect(resEmpty.errors[0].code).toBe('EMPTY_TOKEN');

    const resWhitespace = validatePermissionConfiguration({ permissions: ['   '] });
    expect(resWhitespace.valid).toBe(false);
    expect(resWhitespace.errors[0].code).toBe('WHITESPACE_TOKEN');

    const resNonString = validatePermissionConfiguration({ permissions: ['valid', null as unknown as string] });
    expect(resNonString.valid).toBe(false);
    expect(resNonString.errors[0].code).toBe('NON_STRING_TOKEN');
  });

  it('fails with INVALID_STRATEGY when strategy is unknown', () => {
    const res = validatePermissionConfiguration({
      permissions: ['users:manage'],
      strategy: 'xor' as unknown as 'all',
    });

    expect(res.valid).toBe(false);
    expect(res.errors[0].code).toBe('INVALID_STRATEGY');
  });

  it('emits a warning and deduplicates tokens when redundant duplicates exist', () => {
    const res = validatePermissionConfiguration({
      permissions: ['reports:view', 'reports:view', 'reports:export'],
    });

    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.warnings).toHaveLength(1);
    expect(res.warnings[0].code).toBe('DUPLICATE_TOKEN');
    expect(res.warnings[0].severity).toBe('warning');
    expect(res.warnings[0].path).toBe('permissions[1]');
    expect(res.warnings[0].token).toBe('reports:view');
    expect(res.normalizedTokens).toEqual(['reports:view', 'reports:export']);
  });

  it('rejects array input as INVALID_CONFIG_OBJECT with error severity and path', () => {
    const res = validatePermissionConfiguration(['reports:view']);
    expect(res.valid).toBe(false);
    expect(res.errors[0].code).toBe('INVALID_CONFIG_OBJECT');
    expect(res.errors[0].severity).toBe('error');
    expect(res.errors[0].path).toBe('config');
  });

  describe('knownPermissions catalog validation', () => {
    const catalog = ['employees:view', 'reports:view', 'reports:export'] as const;

    it('passes when all requested permissions exist in knownPermissions', () => {
      const res = validatePermissionConfiguration(
        { permissions: ['employees:view', 'reports:export'], strategy: 'any' },
        { knownPermissions: catalog }
      );

      expect(res.valid).toBe(true);
      expect(res.errors).toHaveLength(0);
      expect(res.normalizedTokens).toEqual(['employees:view', 'reports:export']);
    });

    it('reports UNKNOWN_PERMISSION error with path and token when permission is not in catalog', () => {
      const res = validatePermissionConfiguration(
        { permissions: ['reports:view', 'users:delete'] },
        { knownPermissions: catalog }
      );

      expect(res.valid).toBe(false);
      expect(res.errors).toHaveLength(1);
      expect(res.errors[0].code).toBe('UNKNOWN_PERMISSION');
      expect(res.errors[0].severity).toBe('error');
      expect(res.errors[0].path).toBe('permissions[1]');
      expect(res.errors[0].token).toBe('users:delete');
    });

    it('skips unknown-permission checks when no catalog is supplied', () => {
      const res = validatePermissionConfiguration({ permissions: ['custom:perm'] });
      expect(res.valid).toBe(true);
      expect(res.errors).toHaveLength(0);
    });

    it('does not mutate caller configuration or catalog', () => {
      const cfg = { permissions: ['reports:view', 'reports:export'] };
      const catalogArr = ['reports:view', 'reports:export'];
      const cfgCopy = [...cfg.permissions];
      const catalogCopy = [...catalogArr];

      validatePermissionConfiguration(cfg, { knownPermissions: catalogArr });

      expect(cfg.permissions).toEqual(cfgCopy);
      expect(catalogArr).toEqual(catalogCopy);
    });
  });
});

describe('validateRolePermissionMap (Role Configuration Validation)', () => {
  const catalog = ['employees:view', 'employees:edit', 'reports:view', 'users:manage'] as const;

  it('validates a well-formed role-permission map', () => {
    const res = validateRolePermissionMap(
      {
        Admin: ['employees:view', 'employees:edit', 'users:manage'],
        Staff: ['employees:view', 'reports:view'],
      },
      catalog
    );

    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.warnings).toHaveLength(0);
    expect(res.roleCount).toBe(2);
    expect(res.normalizedRoles['Admin']).toEqual(['employees:view', 'employees:edit', 'users:manage']);
    expect(res.normalizedRoles['Staff']).toEqual(['employees:view', 'reports:view']);
  });

  it('fails with INVALID_ROLE_PERMISSION_MAP when roleMap is null, primitive, or array', () => {
    for (const bad of [null, undefined, 'Admin', 42, ['Admin']]) {
      const res = validateRolePermissionMap(bad);
      expect(res.valid).toBe(false);
      expect(res.errors[0].code).toBe('INVALID_ROLE_PERMISSION_MAP');
      expect(res.errors[0].severity).toBe('error');
      expect(res.errors[0].path).toBe('roleMap');
    }
  });

  it('fails with INVALID_ROLE_NAME for blank or whitespace role names', () => {
    const res = validateRolePermissionMap({
      '': ['employees:view'],
      '   ': ['reports:view'],
    });

    expect(res.valid).toBe(false);
    expect(res.errors).toHaveLength(2);
    expect(res.errors[0].code).toBe('INVALID_ROLE_NAME');
    expect(res.errors[0].severity).toBe('error');
    expect(res.errors[1].code).toBe('INVALID_ROLE_NAME');
  });

  it('fails with INVALID_ROLE_PERMISSION_MAP when a role value is not an array', () => {
    const res = validateRolePermissionMap({
      Admin: 'employees:view',
    });

    expect(res.valid).toBe(false);
    expect(res.errors[0].code).toBe('INVALID_ROLE_PERMISSION_MAP');
    expect(res.errors[0].severity).toBe('error');
    expect(res.errors[0].path).toBe('Admin');
  });

  it('emits EMPTY_ROLE_PERMISSIONS warning without failing validity when a role has an empty array', () => {
    const res = validateRolePermissionMap({
      Guest: [],
    });

    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.warnings).toHaveLength(1);
    expect(res.warnings[0].code).toBe('EMPTY_ROLE_PERMISSIONS');
    expect(res.warnings[0].severity).toBe('warning');
    expect(res.warnings[0].path).toBe('Guest');
  });

  it('fails with INVALID_PERMISSION_TOKEN for empty, whitespace, or non-string tokens in a role', () => {
    const res = validateRolePermissionMap({
      Manager: ['employees:view', '', '   ', 123],
    });

    expect(res.valid).toBe(false);
    expect(res.errors).toHaveLength(3);
    expect(res.errors[0].code).toBe('INVALID_PERMISSION_TOKEN');
    expect(res.errors[0].path).toBe('Manager[1]');
    expect(res.errors[1].code).toBe('INVALID_PERMISSION_TOKEN');
    expect(res.errors[1].path).toBe('Manager[2]');
    expect(res.errors[2].code).toBe('INVALID_PERMISSION_TOKEN');
    expect(res.errors[2].path).toBe('Manager[3]');
  });

  it('emits DUPLICATE_PERMISSION warning for duplicate tokens within a role', () => {
    const res = validateRolePermissionMap({
      Staff: ['employees:view', 'employees:view'],
    });

    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.warnings).toHaveLength(1);
    expect(res.warnings[0].code).toBe('DUPLICATE_PERMISSION');
    expect(res.warnings[0].severity).toBe('warning');
    expect(res.warnings[0].path).toBe('Staff[1]');
    expect(res.warnings[0].token).toBe('employees:view');
    expect(res.normalizedRoles['Staff']).toEqual(['employees:view']);
  });

  it('reports UNKNOWN_PERMISSION error for role tokens absent from knownPermissions catalog', () => {
    const res = validateRolePermissionMap(
      {
        Manager: ['employees:view', 'billing:refund'],
      },
      catalog
    );

    expect(res.valid).toBe(false);
    expect(res.errors).toHaveLength(1);
    expect(res.errors[0].code).toBe('UNKNOWN_PERMISSION');
    expect(res.errors[0].severity).toBe('error');
    expect(res.errors[0].path).toBe('Manager[1]');
    expect(res.errors[0].token).toBe('billing:refund');
  });

  it('does not mutate caller roleMap or knownPermissions', () => {
    const roleMap = { Admin: ['employees:view', 'reports:view'] };
    const known = ['employees:view', 'reports:view'];
    const roleCopy = [...roleMap.Admin];
    const knownCopy = [...known];

    validateRolePermissionMap(roleMap, known);

    expect(roleMap.Admin).toEqual(roleCopy);
    expect(known).toEqual(knownCopy);
  });

  it('emits EMPTY_ROLE_PERMISSION_MAP warning when roleMap has zero roles while keeping valid=true', () => {
    const res = validateRolePermissionMap({});

    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.roleCount).toBe(0);
    expect(res.warnings).toHaveLength(1);
    expect(res.warnings[0].code).toBe('EMPTY_ROLE_PERMISSION_MAP');
    expect(res.warnings[0].severity).toBe('warning');
    expect(res.warnings[0].path).toBe('roleMap');
  });

  it('rejects reserved prototype keys (__proto__, constructor, prototype) with INVALID_ROLE_NAME', () => {
    const jsonPayload = JSON.parse('{"__proto__": ["reports:view"], "Admin": ["reports:view"]}') as Record<string, unknown>;
    const res1 = validateRolePermissionMap(jsonPayload);
    expect(res1.valid).toBe(false);
    expect(res1.errors.some((e) => e.code === 'INVALID_ROLE_NAME')).toBe(true);
    expect(Object.getPrototypeOf(res1.normalizedRoles)).toBe(Object.prototype);
    expect(res1.normalizedRoles['Admin']).toEqual(['reports:view']);

    const res2 = validateRolePermissionMap({
      constructor: ['reports:view'],
      prototype: ['reports:view'],
    });
    expect(res2.valid).toBe(false);
    expect(res2.errors).toHaveLength(2);
    expect(res2.errors[0].code).toBe('INVALID_ROLE_NAME');
    expect(res2.errors[1].code).toBe('INVALID_ROLE_NAME');
  });

  it('ignores inherited prototype properties on roleMap objects', () => {
    const proto = { InheritedRole: ['reports:view'] };
    const map = Object.create(proto) as Record<string, unknown>;
    map['Staff'] = ['reports:view'];

    const res = validateRolePermissionMap(map);
    expect(res.valid).toBe(true);
    expect(res.roleCount).toBe(1);
    expect(res.normalizedRoles['Staff']).toEqual(['reports:view']);
    expect(res.normalizedRoles['InheritedRole']).toBeUndefined();
  });
});
