import { describe, expect, it } from 'vitest';
import type {
  BuiltInMaskStrategy,
  FieldAccessResult,
  FieldAccessRule,
  FieldDisplayState,
  FieldPermissionRequirement,
  HeldPermissionsInput,
  MaskStrategy,
} from '../../masking/src/public-api';

describe('accesslens/masking public type contracts', () => {
  it('supports strongly typed FieldAccessRule, FieldAccessResult, and HeldPermissionsInput definitions', () => {
    const state: FieldDisplayState = 'masked';
    const builtIn: BuiltInMaskStrategy = 'email';
    const strategy: MaskStrategy<string> = builtIn;
    const req: FieldPermissionRequirement = {
      permissions: ['pii:masked'],
      strategy: 'any',
    };
    const held: HeldPermissionsInput = new Set(['pii:masked']);

    const rule: FieldAccessRule<{ ownerId: string }, string> = {
      full: 'pii:full',
      masked: req,
      strategy,
      maskChar: '•',
      when: (ctx) => ctx?.ownerId === 'u-1',
    };

    const result: FieldAccessResult = {
      state,
      displayValue: 'v•••••@example.com',
    };

    expect(held.has('pii:masked')).toBe(true);
    expect(rule.when?.({ ownerId: 'u-1' })).toBe(true);
    expect(result.state).toBe('masked');
  });
});
