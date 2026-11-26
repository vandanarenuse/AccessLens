import { computed, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { PermissionStore } from './permission-store';

describe('PermissionStore (Reactive In-Memory Store)', () => {
  let store: PermissionStore;
  let injector: Injector;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PermissionStore],
    });
    store = TestBed.inject(PermissionStore);
    injector = TestBed.inject(Injector);
  });

  describe('Initial state', () => {
    it('should initialize with an empty set of permissions and deny access', () => {
      const held = store.permissions();
      expect(held.size).toBe(0);
      expect(store.has('reports:view')).toBe(false);

      const result = store.check({ permissions: 'reports:view' });
      expect(result.granted).toBe(false);
      expect(result.reasonCode).toBe('MISSING_PERMISSIONS');
    });
  });

  describe('Setting permissions (set)', () => {
    it('should replace all permissions with valid tokens', () => {
      store.set(['reports:view', 'reports:export']);

      expect(store.permissions().size).toBe(2);
      expect(store.has('reports:view')).toBe(true);
      expect(store.has('reports:export')).toBe(true);
      expect(store.has('users:manage')).toBe(false);
    });

    it('should support passing a single permission string to set', () => {
      store.set('reports:view');

      expect(store.permissions().size).toBe(1);
      expect(store.has('reports:view')).toBe(true);
    });

    it('should replace previous permissions entirely', () => {
      store.set(['reports:view', 'reports:export']);
      store.set(['users:manage']);

      expect(store.permissions().size).toBe(1);
      expect(store.has('reports:view')).toBe(false);
      expect(store.has('users:manage')).toBe(true);
    });

    it('should reject invalid tokens and not introduce them into state', () => {
      expect(() => store.set(['valid:token', ''])).toThrow(TypeError);
      expect(() => store.set(['valid:token', '   '])).toThrow(TypeError);
      expect(() => store.set(null)).toThrow(TypeError);
      expect(() => store.set(undefined)).toThrow(TypeError);
      expect(() => store.set(12345)).toThrow(TypeError);

      // State remains empty
      expect(store.permissions().size).toBe(0);
    });
  });

  describe('Granting and revoking permissions', () => {
    it('should grant a single permission token', () => {
      store.grant('reports:view');

      expect(store.has('reports:view')).toBe(true);
      expect(store.permissions().size).toBe(1);
    });

    it('should grant multiple permission tokens in a batch', () => {
      store.grant(['reports:view', 'reports:export']);

      expect(store.has('reports:view')).toBe(true);
      expect(store.has('reports:export')).toBe(true);
      expect(store.permissions().size).toBe(2);
    });

    it('should deduplicate already held permissions when granting', () => {
      store.grant('reports:view');
      store.grant('reports:view');

      expect(store.permissions().size).toBe(1);
    });

    it('should revoke an existing permission token', () => {
      store.set(['reports:view', 'reports:export']);
      store.revoke('reports:export');

      expect(store.has('reports:view')).toBe(true);
      expect(store.has('reports:export')).toBe(false);
      expect(store.permissions().size).toBe(1);
    });

    it('should revoke multiple permissions in a batch', () => {
      store.set(['reports:view', 'reports:export', 'users:manage']);
      store.revoke(['reports:export', 'users:manage']);

      expect(store.has('reports:view')).toBe(true);
      expect(store.has('reports:export')).toBe(false);
      expect(store.has('users:manage')).toBe(false);
      expect(store.permissions().size).toBe(1);
    });

    it('should ignore revoking tokens that were never held', () => {
      store.set(['reports:view']);
      store.revoke('nonexistent:token');

      expect(store.permissions().size).toBe(1);
      expect(store.has('reports:view')).toBe(true);
    });

    it('should reject invalid grant/revoke arguments and leave state uncorrupted', () => {
      store.set(['reports:view']);

      expect(() => store.grant('')).toThrow(TypeError);
      expect(() => store.grant(['valid', '  '])).toThrow(TypeError);
      expect(() => store.revoke(null)).toThrow(TypeError);

      expect(store.permissions().size).toBe(1);
      expect(store.has('reports:view')).toBe(true);
    });
  });

  describe('Clearing permissions (logout)', () => {
    it('should remove all held permissions when clear() is called', () => {
      store.set(['reports:view', 'reports:export', 'users:manage']);
      expect(store.permissions().size).toBe(3);

      store.clear();

      expect(store.permissions().size).toBe(0);
      expect(store.has('reports:view')).toBe(false);
      expect(store.has('reports:export')).toBe(false);
      expect(store.has('users:manage')).toBe(false);
    });
  });

  describe('Snapshot immutability and mutation defense', () => {
    it('should throw when attempting to invoke mutation methods on the snapshot interface', () => {
      store.set(['reports:view']);
      const snapshot = store.permissions();

      // Mutation methods are not defined on ImmutablePermissionSet; invoking them throws
      expect(() => (snapshot as unknown as { add: (k: string) => void }).add('hacked:permission')).toThrow(
        TypeError
      );
    });

    it('should defend against Set.prototype.add.call injection attacks', () => {
      store.set(['reports:view']);
      const snapshot = store.permissions();

      // Attempting to bypass encapsulation by calling Set.prototype directly throws incompatible receiver TypeError
      expect(() => Set.prototype.add.call(snapshot, 'hacked:permission')).toThrow(TypeError);

      // Verify the store is completely unaffected
      expect(store.permissions().size).toBe(1);
      expect(store.has('reports:view')).toBe(true);
      expect(store.has('hacked:permission')).toBe(false);
    });

    it('should defend against Set.prototype.delete.call and clear.call injection attacks', () => {
      store.set(['reports:view']);
      const snapshot = store.permissions();

      expect(() => Set.prototype.delete.call(snapshot, 'reports:view')).toThrow(TypeError);
      expect(() => Set.prototype.clear.call(snapshot)).toThrow(TypeError);

      expect(store.permissions().size).toBe(1);
      expect(store.has('reports:view')).toBe(true);
    });

    it('should defend against property inspection and reflection attacks via WeakMap encapsulation', () => {
      store.set(['reports:view']);
      const snapshot = store.permissions();

      // No underlying data property is exposed on the snapshot instance
      expect((snapshot as unknown as Record<string, unknown>)['_data']).toBeUndefined();
      expect(Reflect.get(snapshot, '_data')).toBeUndefined();
      expect(Reflect.get(snapshot, 'data')).toBeUndefined();
      expect(Object.getOwnPropertyNames(snapshot)).toEqual([]);
      expect(Object.getOwnPropertySymbols(snapshot)).toEqual([]);
    });

    it('should defend against property assignment tampering via Object.freeze', () => {
      store.set(['reports:view']);
      const snapshot = store.permissions();

      expect(() => {
        (snapshot as unknown as { has: unknown }).has = () => true;
      }).toThrow(TypeError);
    });

    it('should not mutate previously obtained snapshots when the store updates', () => {
      store.set(['initial:perm']);
      const snapshotBefore = store.permissions();

      store.grant('subsequent:perm');
      const snapshotAfter = store.permissions();

      expect(snapshotBefore.size).toBe(1);
      expect(snapshotBefore.has('initial:perm')).toBe(true);
      expect(snapshotBefore.has('subsequent:perm')).toBe(false);

      expect(snapshotAfter.size).toBe(2);
      expect(snapshotAfter.has('initial:perm')).toBe(true);
      expect(snapshotAfter.has('subsequent:perm')).toBe(true);
    });
  });

  describe('Reactivity & computed signals', () => {
    it('should propagate state updates to computed signals', () => {
      runInInjectionContext(injector, () => {
        const canExport = computed(() => store.has('reports:export'));

        expect(canExport()).toBe(false);

        store.grant('reports:export');
        expect(canExport()).toBe(true);

        store.revoke('reports:export');
        expect(canExport()).toBe(false);

        store.set(['reports:export']);
        expect(canExport()).toBe(true);

        store.clear();
        expect(canExport()).toBe(false);
      });
    });
  });

  describe('Consistency with Pure Central Evaluator', () => {
    it('should evaluate multi-permission checks matching evaluator contract', () => {
      store.set(['reports:view', 'reports:export']);

      const allCheck = store.check({
        permissions: ['reports:view', 'reports:export'],
        strategy: 'all',
      });
      expect(allCheck.granted).toBe(true);
      expect(allCheck.reasonCode).toBe('ACCESS_GRANTED');

      const anyCheck = store.check({
        permissions: ['reports:export', 'users:manage'],
        strategy: 'any',
      });
      expect(anyCheck.granted).toBe(true);
      expect(anyCheck.reasonCode).toBe('ACCESS_GRANTED');

      const missingCheck = store.check({
        permissions: ['users:manage'],
      });
      expect(missingCheck.granted).toBe(false);
      expect(missingCheck.reasonCode).toBe('MISSING_PERMISSIONS');
    });

    it('should safely return false for invalid has() calls', () => {
      expect(store.has('')).toBe(false);
      expect(store.has('   ')).toBe(false);
      expect(store.has(null)).toBe(false);
      expect(store.has(undefined)).toBe(false);
      expect(store.has(12345)).toBe(false);
    });
  });
});
