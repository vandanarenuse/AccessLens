import { describe, expect, it } from 'vitest';
import {
  evaluateFieldAccess,
  FieldAccessRule,
  HeldPermissionsInput,
} from '../../masking/src/public-api';
import { ImmutablePermissionSet } from './store/permission-store';

describe('evaluateFieldAccess (Pure Field Access Evaluator — Phase 4.2A)', () => {
  describe('Permission decision semantics', () => {
    const emailRule: FieldAccessRule = {
      full: 'pii:full',
      masked: 'pii:masked',
      strategy: 'email',
    };

    it('reveals original value when full permission is granted', () => {
      const result = evaluateFieldAccess(['pii:full'], 'vandana@example.com', emailRule);
      expect(result).toEqual({ state: 'full', displayValue: 'vandana@example.com' });
      expect(Object.isFrozen(result)).toBe(true);
    });

    it('falls back to masked value when full is denied and masked is granted', () => {
      const result = evaluateFieldAccess(['pii:masked'], 'vandana@example.com', emailRule);
      expect(result).toEqual({ state: 'masked', displayValue: 'v••••••@example.com' });
      expect(Object.isFrozen(result)).toBe(true);
    });

    it('returns hidden with empty displayValue when neither full nor masked is granted', () => {
      const result = evaluateFieldAccess(['other:perm'], 'vandana@example.com', emailRule);
      expect(result).toEqual({ state: 'hidden', displayValue: '' });
      expect(Object.isFrozen(result)).toBe(true);
    });

    it('supports any and all strategies via PermissionCheck', () => {
      const rule: FieldAccessRule = {
        full: { permissions: ['pii:full', 'audit:read'], strategy: 'all' },
        masked: { permissions: ['pii:masked', 'support:view'], strategy: 'any' },
        strategy: 'last4',
      };

      expect(evaluateFieldAccess(['pii:full'], '1234567890', rule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });

      expect(evaluateFieldAccess(['pii:full', 'audit:read'], '1234567890', rule)).toEqual({
        state: 'full',
        displayValue: '1234567890',
      });

      expect(evaluateFieldAccess(['support:view'], '1234567890', rule)).toEqual({
        state: 'masked',
        displayValue: '••••••7890',
      });
    });

    it('defaults masking strategy to full when strategy is omitted', () => {
      const result = evaluateFieldAccess(['pii:masked'], 'secret123', { masked: 'pii:masked' });
      expect(result).toEqual({ state: 'masked', displayValue: '•••••••••' });
    });

    it('fails closed on missing permissions, empty requirements, and invalid rules', () => {
      expect(evaluateFieldAccess([], 'secret', emailRule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], 'secret', null)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], 'secret', undefined)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], 'secret', {})).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], 'secret', { full: '' })).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], 'secret', { full: [] })).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(
        evaluateFieldAccess(['pii:full'], 'secret', [] as unknown as FieldAccessRule)
      ).toEqual({
        state: 'hidden',
        displayValue: '',
      });
    });

    it('evaluates when(context) eligibility first and fails closed on false, non-boolean, or thrown errors', () => {
      const rule: FieldAccessRule<{ eligible: boolean }> = {
        full: 'pii:full',
        when: (ctx) => ctx?.eligible === true,
      };

      expect(evaluateFieldAccess(['pii:full'], 'secret', rule, { eligible: true })).toEqual({
        state: 'full',
        displayValue: 'secret',
      });
      expect(evaluateFieldAccess(['pii:full'], 'secret', rule, { eligible: false })).toEqual({
        state: 'hidden',
        displayValue: '',
      });

      const nonBoolRule: FieldAccessRule = {
        full: 'pii:full',
        when: (() => 'yes') as unknown as () => boolean,
      };
      expect(evaluateFieldAccess(['pii:full'], 'secret', nonBoolRule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });

      const throwingRule: FieldAccessRule = {
        full: 'pii:full',
        when: () => {
          throw new Error('boom');
        },
      };
      expect(evaluateFieldAccess(['pii:full'], 'secret', throwingRule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
    });
  });

  describe('Built-in masking strategies & edge cases', () => {
    it('masks with full strategy and custom maskChar', () => {
      expect(
        evaluateFieldAccess(['pii:masked'], '5551234567', {
          masked: 'pii:masked',
          strategy: 'full',
        })
      ).toEqual({ state: 'masked', displayValue: '••••••••••' });

      expect(
        evaluateFieldAccess(['pii:masked'], '5551234567', {
          masked: 'pii:masked',
          strategy: 'full',
          maskChar: '*',
        })
      ).toEqual({ state: 'masked', displayValue: '**********' });
    });

    it('masks email addresses safely including single-char local parts and malformed emails', () => {
      const rule: FieldAccessRule = { masked: 'pii:masked', strategy: 'email' };

      expect(evaluateFieldAccess(['pii:masked'], 'v@example.com', rule)).toEqual({
        state: 'masked',
        displayValue: '•@example.com',
      });
      expect(evaluateFieldAccess(['pii:masked'], 'user+tag@sub.example.com', rule)).toEqual({
        state: 'masked',
        displayValue: 'u•••••••@sub.example.com',
      });
      expect(evaluateFieldAccess(['pii:masked'], 'not-an-email', rule)).toEqual({
        state: 'masked',
        displayValue: '••••••••••••',
      });
    });

    it('masks last4 and never reveals strings of length 4 or fewer', () => {
      const rule: FieldAccessRule = { masked: 'pii:masked', strategy: 'last4' };

      expect(evaluateFieldAccess(['pii:masked'], '1234567890', rule)).toEqual({
        state: 'masked',
        displayValue: '••••••7890',
      });
      expect(evaluateFieldAccess(['pii:masked'], '1234', rule)).toEqual({
        state: 'masked',
        displayValue: '••••',
      });
      expect(evaluateFieldAccess(['pii:masked'], '12', rule)).toEqual({
        state: 'masked',
        displayValue: '••',
      });
    });

    it('handles null, undefined, and empty strings predictably', () => {
      const rule: FieldAccessRule = { full: 'pii:full', masked: 'pii:masked', strategy: 'email' };

      expect(evaluateFieldAccess(['pii:full'], null, rule)).toEqual({
        state: 'full',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:masked'], undefined, rule)).toEqual({
        state: 'masked',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:masked'], '', rule)).toEqual({
        state: 'masked',
        displayValue: '',
      });
      expect(evaluateFieldAccess([], null, rule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
    });

    it('handles numbers, booleans, valid Dates, and fails closed on invalid Dates or NaN', () => {
      const rule: FieldAccessRule = { full: 'pii:full', masked: 'pii:masked', strategy: 'last4' };
      const validDate = new Date('2026-12-09T10:00:00.000Z');
      const invalidDate = new Date('invalid-date');

      expect(evaluateFieldAccess(['pii:masked'], 9876543210, rule)).toEqual({
        state: 'masked',
        displayValue: '••••••3210',
      });
      expect(evaluateFieldAccess(['pii:full'], true, rule)).toEqual({
        state: 'full',
        displayValue: 'true',
      });
      expect(evaluateFieldAccess(['pii:full'], validDate, rule)).toEqual({
        state: 'full',
        displayValue: '2026-12-09T10:00:00.000Z',
      });
      expect(evaluateFieldAccess(['pii:full'], invalidDate, rule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], Number.NaN, rule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
    });

    it('fails closed on unsupported objects, arrays, functions, symbols, and invalid string strategies', () => {
      const rule: FieldAccessRule = { full: 'pii:full', masked: 'pii:masked' };

      expect(evaluateFieldAccess(['pii:full'], { secret: 1 }, rule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], ['a', 'b'], rule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], () => 'x', rule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
      expect(evaluateFieldAccess(['pii:full'], Symbol('s'), rule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });

      const unknownStrategyRule: FieldAccessRule = {
        masked: 'pii:masked',
        strategy: 'unknown-strategy' as unknown as FieldAccessRule['strategy'],
      };
      expect(evaluateFieldAccess(['pii:masked'], 'abc', unknownStrategyRule)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
    });

    it('supports custom masking strategies and fails closed if strategy throws or returns non-string', () => {
      const validCustom: FieldAccessRule<unknown, string> = {
        full: 'pii:full',
        masked: 'pii:masked',
        strategy: (v) => `[REDACTED:${v.slice(-2)}]`,
      };
      expect(evaluateFieldAccess(['pii:masked'], 'secret-99', validCustom)).toEqual({
        state: 'masked',
        displayValue: '[REDACTED:99]',
      });
      expect(evaluateFieldAccess([], 'secret-99', validCustom)).toEqual({
        state: 'hidden',
        displayValue: '',
      });

      const emptyReturnCustom: FieldAccessRule<unknown, string> = {
        masked: 'pii:masked',
        strategy: () => '',
      };
      expect(evaluateFieldAccess(['pii:masked'], 'secret-99', emptyReturnCustom)).toEqual({
        state: 'masked',
        displayValue: '',
      });

      const throwingCustom: FieldAccessRule<unknown, string> = {
        masked: 'pii:masked',
        strategy: () => {
          throw new Error('formatter failed');
        },
      };
      expect(evaluateFieldAccess(['pii:masked'], 'secret-99', throwingCustom)).toEqual({
        state: 'hidden',
        displayValue: '',
      });

      const nonStringCustom: FieldAccessRule<unknown, string> = {
        masked: 'pii:masked',
        strategy: (() => 12345) as unknown as (v: string) => string,
      };
      expect(evaluateFieldAccess(['pii:masked'], 'secret-99', nonStringCustom)).toEqual({
        state: 'hidden',
        displayValue: '',
      });

      const nullReturnCustom: FieldAccessRule<unknown, string> = {
        masked: 'pii:masked',
        strategy: (() => null) as unknown as (v: string) => string,
      };
      expect(evaluateFieldAccess(['pii:masked'], 'secret-99', nullReturnCustom)).toEqual({
        state: 'hidden',
        displayValue: '',
      });
    });

    it('handles multi-byte Unicode code points safely without splitting surrogate pairs', () => {
      const result = evaluateFieldAccess(['pii:masked'], '🔐🔑12345', {
        masked: 'pii:masked',
        strategy: 'last4',
      });
      expect(result).toEqual({ state: 'masked', displayValue: '•••2345' });
    });

    it('snapshots mutable array/Set inputs and never mutates caller objects', () => {
      const perms: string[] = ['pii:masked'];
      const heldSet: HeldPermissionsInput = new ImmutablePermissionSet(perms);
      const context = { id: 'emp-1' };
      const rule: FieldAccessRule<{ id: string }> = {
        masked: 'pii:masked',
        strategy: 'last4',
        when: (c) => c?.id === 'emp-1',
      };

      const res1 = evaluateFieldAccess(perms, '99991234', rule, context);
      const res2 = evaluateFieldAccess(heldSet, '99991234', rule, context);

      expect(res1).toEqual({ state: 'masked', displayValue: '••••1234' });
      expect(res2).toEqual({ state: 'masked', displayValue: '••••1234' });
      expect(perms).toEqual(['pii:masked']);
      expect(context).toEqual({ id: 'emp-1' });
    });
  });
});
