import { describe, expect, it } from 'vitest';
import { validatePermissionConfiguration } from './permission-validator';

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
    expect(res.warnings[0].token).toBe('reports:view');
    expect(res.normalizedTokens).toEqual(['reports:view', 'reports:export']);
  });
});
