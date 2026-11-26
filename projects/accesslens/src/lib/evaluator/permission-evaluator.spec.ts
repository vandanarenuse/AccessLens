import { describe, expect, it } from 'vitest';
import { evaluatePermissionCheck } from './permission-evaluator';
import { PermissionToken } from '../types/permission-types';

describe('evaluatePermissionCheck (Pure Evaluator)', () => {
  const heldAdmin = new Set<PermissionToken>(['reports:view', 'reports:export', 'users:manage']);
  const heldStaff = new Set<PermissionToken>(['reports:view']);
  const heldEmpty = new Set<PermissionToken>();

  describe('Single permission checks', () => {
    it('should grant access when single requested permission is held', () => {
      const result = evaluatePermissionCheck(heldStaff, { permissions: 'reports:view' });

      expect(result.granted).toBe(true);
      expect(result.reasonCode).toBe('ACCESS_GRANTED');
      expect(result.strategy).toBe('all');
      expect(result.missing).toEqual([]);
    });

    it('should deny access when single requested permission is not held', () => {
      const result = evaluatePermissionCheck(heldStaff, { permissions: 'reports:export' });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('MISSING_PERMISSIONS');
      expect(result.strategy).toBe('all');
      expect(result.missing).toEqual(['reports:export']);
    });
  });

  describe("Strategy 'all'", () => {
    it('should grant access when all requested permissions are held', () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['reports:view', 'reports:export'],
        strategy: 'all',
      });

      expect(result.granted).toBe(true);
      expect(result.reasonCode).toBe('ACCESS_GRANTED');
      expect(result.strategy).toBe('all');
      expect(result.missing).toEqual([]);
    });

    it('should deny access when only a subset of requested permissions is held (partial match)', () => {
      const result = evaluatePermissionCheck(heldStaff, {
        permissions: ['reports:view', 'reports:export'],
        strategy: 'all',
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('MISSING_PERMISSIONS');
      expect(result.strategy).toBe('all');
      expect(result.missing).toEqual(['reports:export']);
    });

    it('should deny access when none of requested permissions are held', () => {
      const result = evaluatePermissionCheck(heldEmpty, {
        permissions: ['reports:view', 'reports:export'],
        strategy: 'all',
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('MISSING_PERMISSIONS');
      expect(result.missing).toEqual(['reports:view', 'reports:export']);
    });
  });

  describe("Strategy 'any'", () => {
    it('should grant access when at least one requested permission is held (partial match)', () => {
      const result = evaluatePermissionCheck(heldStaff, {
        permissions: ['reports:view', 'reports:export'],
        strategy: 'any',
      });

      expect(result.granted).toBe(true);
      expect(result.reasonCode).toBe('ACCESS_GRANTED');
      expect(result.strategy).toBe('any');
      expect(result.missing).toEqual(['reports:export']);
    });

    it('should grant access when all requested permissions are held (complete match)', () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['reports:view', 'reports:export'],
        strategy: 'any',
      });

      expect(result.granted).toBe(true);
      expect(result.reasonCode).toBe('ACCESS_GRANTED');
      expect(result.strategy).toBe('any');
    });

    it('should deny access when none of requested permissions are held', () => {
      const result = evaluatePermissionCheck(heldStaff, {
        permissions: ['users:manage', 'settings:write'],
        strategy: 'any',
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('MISSING_PERMISSIONS');
      expect(result.strategy).toBe('any');
      expect(result.missing).toEqual(['users:manage', 'settings:write']);
    });
  });

  describe('Default strategy behavior', () => {
    it("should default to 'all' strategy when strategy is omitted", () => {
      const result = evaluatePermissionCheck(heldStaff, {
        permissions: ['reports:view', 'reports:export'],
      });

      expect(result.strategy).toBe('all');
      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('MISSING_PERMISSIONS');
      expect(result.missing).toEqual(['reports:export']);
    });

    it("should default to 'all' strategy when strategy is explicitly undefined", () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['reports:view', 'reports:export'],
        strategy: undefined,
      });

      expect(result.strategy).toBe('all');
      expect(result.granted).toBe(true);
      expect(result.reasonCode).toBe('ACCESS_GRANTED');
    });
  });

  describe('Empty requested permissions (fail-closed)', () => {
    it("should deny access when requested permissions array is empty under 'all'", () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: [],
        strategy: 'all',
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('EMPTY_REQUESTED_PERMISSIONS');
    });

    it("should deny access when requested permissions array is empty under 'any'", () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: [],
        strategy: 'any',
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('EMPTY_REQUESTED_PERMISSIONS');
    });
  });

  describe('Token validation and deduplication', () => {
    it('should reject empty string token with INVALID_TOKEN reason code', () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: '',
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('INVALID_TOKEN');
    });

    it('should reject whitespace-only token with INVALID_TOKEN reason code', () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: '    ',
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('INVALID_TOKEN');
    });

    it('should reject array containing invalid tokens', () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['reports:view', '', 'reports:export'],
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('INVALID_TOKEN');
    });

    it('should reject array containing null or non-string tokens', () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['reports:view', null as unknown as string],
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('INVALID_TOKEN');
    });

    it('should cleanly deduplicate tokens and trim valid whitespace', () => {
      const result = evaluatePermissionCheck(heldStaff, {
        permissions: [' reports:view ', 'reports:view', 'reports:view'],
        strategy: 'all',
      });

      expect(result.granted).toBe(true);
      expect(result.reasonCode).toBe('ACCESS_GRANTED');
    });
  });

  describe('Malformed runtime inputs & safety checks', () => {
    it('should deny access when checkConfig is null or undefined', () => {
      expect(evaluatePermissionCheck(heldAdmin, null).granted).toBe(false);
      expect(evaluatePermissionCheck(heldAdmin, null).reasonCode).toBe('MALFORMED_CHECK');

      expect(evaluatePermissionCheck(heldAdmin, undefined).granted).toBe(false);
      expect(evaluatePermissionCheck(heldAdmin, undefined).reasonCode).toBe('MALFORMED_CHECK');
    });

    it('should deny access when checkConfig is not an object', () => {
      expect(evaluatePermissionCheck(heldAdmin, 'reports:view').granted).toBe(false);
      expect(evaluatePermissionCheck(heldAdmin, 12345).granted).toBe(false);
      expect(evaluatePermissionCheck(heldAdmin, true).granted).toBe(false);
    });

    it('should deny access when permissions property is missing or null', () => {
      expect(evaluatePermissionCheck(heldAdmin, {}).reasonCode).toBe('MALFORMED_CHECK');
      expect(evaluatePermissionCheck(heldAdmin, { permissions: null }).reasonCode).toBe(
        'MALFORMED_CHECK'
      );
    });

    it('should deny access when strategy is an invalid string', () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['reports:view'],
        strategy: 'invalid_strategy' as unknown as 'all',
      });

      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('INVALID_STRATEGY');
    });

    it('should handle malformed heldPermissions gracefully (fail-closed)', () => {
      const resultNull = evaluatePermissionCheck(null, { permissions: 'reports:view' });
      expect(resultNull.granted).toBe(false);
      expect(resultNull.reasonCode).toBe('MISSING_PERMISSIONS');

      const resultUndefined = evaluatePermissionCheck(undefined, { permissions: 'reports:view' });
      expect(resultUndefined.granted).toBe(false);

      const resultArray = evaluatePermissionCheck(['reports:view'], {
        permissions: 'reports:view',
      });
      expect(resultArray.granted).toBe(true);
    });
  });
});

