import { computed, Injector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { PermissionStore } from './permission-store';
import { PermissionCheck } from '../types/permission-types';
import { provideAccessLens } from '../config/accesslens-config';
import { RolePermissionMap } from '../validator/permission-validator';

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
      expect(() => store.set(null as unknown as string)).toThrow(TypeError);
      expect(() => store.set(undefined as unknown as string)).toThrow(TypeError);
      expect(() => store.set(12345 as unknown as string)).toThrow(TypeError);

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
      expect(() => store.revoke(null as unknown as string)).toThrow(TypeError);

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
      expect(store.has(null as unknown as string)).toBe(false);
      expect(store.has(undefined as unknown as string)).toBe(false);
      expect(store.has(12345 as unknown as string)).toBe(false);
    });
  });
});

describe('PermissionStore — Runtime Role-to-Permission Resolution', () => {
  const DEFAULT_ROLE_MAP: RolePermissionMap = {
    Admin: ['users.read', 'users.create', 'reports.view'],
    Manager: ['users.read', 'reports.view'],
    Viewer: ['reports.view'],
    Guest: [],
  };

  function setupWithRoleMap(roleMap: unknown): PermissionStore {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideAccessLens({ roleMap: roleMap as RolePermissionMap })],
    });
    return TestBed.inject(PermissionStore);
  }

  it('resolves single-role permissions into the store', () => {
    const store = setupWithRoleMap(DEFAULT_ROLE_MAP);
    store.setRoles('Manager');

    expect(Array.from(store.roles())).toEqual(['Manager']);
    expect(store.has('users.read')).toBe(true);
    expect(store.has('reports.view')).toBe(true);
    expect(store.has('users.create')).toBe(false);
  });

  it('resolves multiple roles using union semantics and deduplicates duplicate roles', () => {
    const store = setupWithRoleMap(DEFAULT_ROLE_MAP);
    store.setRoles(['Viewer', 'Manager', 'Viewer']);

    expect(Array.from(store.roles())).toEqual(['Viewer', 'Manager']);
    expect(store.has('users.read')).toBe(true);
    expect(store.has('reports.view')).toBe(true);
    expect(store.has('users.create')).toBe(false);
  });

  it('replaces active roles on setRoles() without leaving stale permissions', () => {
    const store = setupWithRoleMap(DEFAULT_ROLE_MAP);
    store.setRoles(['Admin']);
    expect(store.has('users.create')).toBe(true);

    store.setRoles(['Viewer']);
    expect(store.has('users.create')).toBe(false);
    expect(store.has('users.read')).toBe(false);
    expect(store.has('reports.view')).toBe(true);

    store.setRoles([]);
    expect(store.roles().size).toBe(0);
    expect(store.permissions().size).toBe(0);
  });

  it('supports grantRole and revokeRole while preserving overlapping permissions from other active roles', () => {
    const store = setupWithRoleMap(DEFAULT_ROLE_MAP);
    store.setRoles(['Manager']);
    store.grantRole('Admin');

    expect(store.has('users.create')).toBe(true);
    expect(store.has('users.read')).toBe(true);

    store.revokeRole('Admin');
    expect(store.has('users.create')).toBe(false);
    expect(store.has('users.read')).toBe(true);
    expect(store.has('reports.view')).toBe(true);
  });

  it('fails closed for unknown roles and roles with empty permissions', () => {
    const store = setupWithRoleMap(DEFAULT_ROLE_MAP);
    store.setRoles(['UnknownRole', 'Guest']);

    expect(store.permissions().size).toBe(0);
    expect(store.has('users.read')).toBe(false);
    expect(store.check({ permissions: ['users.read'] }).granted).toBe(false);
  });

  it('fails closed when configured roleMap is empty or invalid (including prototype-polluting keys)', () => {
    const emptyStore = setupWithRoleMap({});
    emptyStore.setRoles(['Admin']);
    expect(emptyStore.permissions().size).toBe(0);

    const invalidMap = JSON.parse('{"__proto__": ["*"]}');
    const protoStore = setupWithRoleMap(invalidMap);
    protoStore.grantRole('Admin');
    expect(protoStore.permissions().size).toBe(0);

    const malformedStore = setupWithRoleMap({ Admin: 'not-an-array' });
    malformedStore.setRoles(['Admin']);
    expect(malformedStore.permissions().size).toBe(0);
  });

  it('rejects malformed or reserved role names on runtime mutations', () => {
    const store = setupWithRoleMap(DEFAULT_ROLE_MAP);
    expect(() => store.setRoles(null as unknown as string)).toThrow(TypeError);
    expect(() => store.setRoles([''])).toThrow(TypeError);
    expect(() => store.grantRole('   ')).toThrow(TypeError);
    expect(() => store.grantRole('__proto__')).toThrow(TypeError);
    expect(() => store.revokeRole('constructor')).toThrow(TypeError);
    expect(() => store.setRoles(['prototype'])).toThrow(TypeError);
  });

  it('clears both roles and direct permissions on clear() and preserves direct permissions on clearRoles()', () => {
    const store = setupWithRoleMap(DEFAULT_ROLE_MAP);
    store.grant('billing.view');
    store.setRoles(['Manager']);

    expect(store.has('billing.view')).toBe(true);
    expect(store.has('users.read')).toBe(true);

    store.clearRoles();
    expect(store.roles().size).toBe(0);
    expect(store.has('users.read')).toBe(false);
    expect(store.has('billing.view')).toBe(true);

    store.setRoles(['Admin']);
    // @ts-expect-error compile-time check: bare string is not a PermissionCheck
    expect(store.check('users.create').granted).toBe(false);
    // @ts-expect-error compile-time check: malformed object missing permissions
    expect(store.check({ perms: ['users.create'] } as PermissionCheck).granted).toBe(false);
    store.clear();
    expect(store.roles().size).toBe(0);
    expect(store.permissions().size).toBe(0);
    expect(store.has('billing.view')).toBe(false);
    expect(store.has('users.create')).toBe(false);
  });
});
