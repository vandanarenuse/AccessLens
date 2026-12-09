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

    it('should handle malformed heldPermissions gracefully (fail-closed) and reject invalid types at compile time', () => {
      // @ts-expect-error compile-time check: null is not a valid heldPermissions input
      const resultNull = evaluatePermissionCheck(null, { permissions: 'reports:view' });
      expect(resultNull.granted).toBe(false);
      expect(resultNull.reasonCode).toBe('MISSING_PERMISSIONS');

      // @ts-expect-error compile-time check: undefined is not a valid heldPermissions input
      const resultUndefined = evaluatePermissionCheck(undefined, { permissions: 'reports:view' });
      expect(resultUndefined.granted).toBe(false);

      // @ts-expect-error compile-time check: bare string is not a valid heldPermissions input
      expect(evaluatePermissionCheck('reports:view', { permissions: 'reports:view' }).granted).toBe(false);

      expect(
        evaluatePermissionCheck(123 as unknown as readonly string[], { permissions: 'reports:view' }).granted
      ).toBe(false);

      const readonlyArray: readonly string[] = ['reports:view', 'reports:export'];
      const resultArray = evaluatePermissionCheck(readonlyArray, {
        permissions: ['reports:view', 'users:manage'],
        strategy: 'any',
      });
      expect(resultArray.granted).toBe(true);
      expect(resultArray.matched).toEqual(['reports:view']);

      const readonlySet: ReadonlySet<string> = new Set(['reports:view', 'reports:export']);
      const resultSet = evaluatePermissionCheck(readonlySet, {
        permissions: ['reports:view', 'reports:export'],
        strategy: 'all',
      });
      expect(resultSet.granted).toBe(true);

      expect(evaluatePermissionCheck([], { permissions: 'reports:view' }).granted).toBe(false);
      expect(evaluatePermissionCheck(new Set<string>(), { permissions: 'reports:view' }).granted).toBe(false);
    });
  });

  describe('matched field semantics, ordering, deduplication, and immutability', () => {
    it("should populate matched and empty missing when strategy 'all' has all permissions granted", () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['users:manage', 'reports:view', 'reports:export'],
        strategy: 'all',
      });

      expect(result.granted).toBe(true);
      expect(result.matched).toEqual(['users:manage', 'reports:view', 'reports:export']);
      expect(result.missing).toEqual([]);
    });

    it("should populate partial matched and missing when strategy 'all' is partially granted", () => {
      const result = evaluatePermissionCheck(heldStaff, {
        permissions: ['reports:export', 'reports:view', 'users:manage'],
        strategy: 'all',
      });

      expect(result.granted).toBe(false);
      expect(result.matched).toEqual(['reports:view']);
      expect(result.missing).toEqual(['reports:export', 'users:manage']);
    });

    it("should return empty matched and full missing when strategy 'all' has none granted", () => {
      const result = evaluatePermissionCheck(heldEmpty, {
        permissions: ['reports:view', 'reports:export'],
        strategy: 'all',
      });

      expect(result.granted).toBe(false);
      expect(result.matched).toEqual([]);
      expect(result.missing).toEqual(['reports:view', 'reports:export']);
    });

    it("should populate all matched and empty missing when strategy 'any' has all permissions granted", () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['reports:export', 'reports:view'],
        strategy: 'any',
      });

      expect(result.granted).toBe(true);
      expect(result.matched).toEqual(['reports:export', 'reports:view']);
      expect(result.missing).toEqual([]);
    });

    it("should populate every matched permission (not just first) and missing when strategy 'any' is partially granted", () => {
      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: ['settings:write', 'reports:export', 'billing:read', 'reports:view'],
        strategy: 'any',
      });

      expect(result.granted).toBe(true);
      expect(result.matched).toEqual(['reports:export', 'reports:view']);
      expect(result.missing).toEqual(['settings:write', 'billing:read']);
    });

    it("should return empty matched and full missing when strategy 'any' has none granted", () => {
      const result = evaluatePermissionCheck(heldEmpty, {
        permissions: ['reports:view', 'users:manage'],
        strategy: 'any',
      });

      expect(result.granted).toBe(false);
      expect(result.matched).toEqual([]);
      expect(result.missing).toEqual(['reports:view', 'users:manage']);
    });

    it('should preserve request order and deduplicate matched and missing arrays', () => {
      const callerRequested = ['users:manage', 'reports:view', 'users:manage', 'billing:pay', 'reports:view'];
      const callerSnapshot = [...callerRequested];

      const result = evaluatePermissionCheck(heldAdmin, {
        permissions: callerRequested,
        strategy: 'any',
      });

      expect(result.granted).toBe(true);
      expect(result.matched).toEqual(['users:manage', 'reports:view']);
      expect(result.missing).toEqual(['billing:pay']);
      expect(callerRequested).toEqual(callerSnapshot);
    });

    it('should return empty matched and missing arrays on empty, invalid, and malformed inputs', () => {
      const invalidCases: unknown[] = [
        null,
        undefined,
        'not-an-object',
        {},
        { permissions: null },
        { permissions: [] },
        { permissions: [''] },
        { permissions: ['reports:view', '   '] },
        { permissions: ['reports:view'], strategy: 'bogus' },
      ];

      for (const badInput of invalidCases) {
        const res = evaluatePermissionCheck(heldAdmin, badInput);
        expect(res.granted).toBe(false);
        expect(res.matched).toEqual([]);
        expect(res.missing).toEqual([]);
      }
    });

    it('should return runtime-immutable (frozen) matched and missing arrays across all outcomes', () => {
      const partialRes = evaluatePermissionCheck(heldStaff, {
        permissions: ['reports:view', 'reports:export'],
        strategy: 'any',
      });

      expect(Object.isFrozen(partialRes.matched)).toBe(true);
      expect(Object.isFrozen(partialRes.missing)).toBe(true);
      expect(() => {
        (partialRes.matched as string[]).push('hack:token');
      }).toThrow(TypeError);
      expect(() => {
        (partialRes.missing as string[])[0] = 'tampered';
      }).toThrow(TypeError);
      expect(partialRes.matched).toEqual(['reports:view']);
      expect(partialRes.missing).toEqual(['reports:export']);

      const invalidRes = evaluatePermissionCheck(heldAdmin, { permissions: [] });
      expect(Object.isFrozen(invalidRes.matched)).toBe(true);
      expect(Object.isFrozen(invalidRes.missing)).toBe(true);
      expect(() => {
        (invalidRes.matched as string[]).push('hack:token');
      }).toThrow(TypeError);
      expect(invalidRes.matched).toEqual([]);
    });
  });
});

