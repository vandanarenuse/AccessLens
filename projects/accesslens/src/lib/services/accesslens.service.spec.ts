import { ApplicationInitStatus, inject, provideAppInitializer } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { provideAccessLens } from '../config/accesslens-config';
import { PermissionCheck } from '../types/permission-types';
import { AccessLensService } from './accesslens.service';
import { PermissionStore } from '../store/permission-store';

describe('AccessLensService', () => {
  let service: AccessLensService;
  let store: PermissionStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [AccessLensService, PermissionStore],
    });
    service = TestBed.inject(AccessLensService);
    store = TestBed.inject(PermissionStore);
  });

  describe('Single permission checks (has)', () => {
    it('should return a reactive signal that evaluates single permission', () => {
      const hasExport = service.has('reports:export');
      expect(hasExport()).toBe(false);

      service.grant('reports:export');
      expect(hasExport()).toBe(true);

      service.revoke('reports:export');
      expect(hasExport()).toBe(false);
    });

    it('should return false for invalid or whitespace tokens', () => {
      const hasInvalid = service.has('');
      expect(hasInvalid()).toBe(false);

      const hasWhitespace = service.has('   ');
      expect(hasWhitespace()).toBe(false);

      const hasNull = service.has(null as unknown as string);
      expect(hasNull()).toBe(false);
    });
  });

  describe('Multi-permission checks (check)', () => {
    it("should evaluate 'all' strategy reactively", () => {
      const canViewAndExport = service.check({
        permissions: ['reports:view', 'reports:export'],
        strategy: 'all',
      });

      expect(canViewAndExport()).toBe(false);

      service.set(['reports:view']);
      expect(canViewAndExport()).toBe(false);

      service.grant('reports:export');
      expect(canViewAndExport()).toBe(true);

      service.revoke('reports:view');
      expect(canViewAndExport()).toBe(false);
    });

    it("should evaluate 'any' strategy reactively", () => {
      const canAccessEither = service.check({
        permissions: ['reports:export', 'admin:access'],
        strategy: 'any',
      });

      expect(canAccessEither()).toBe(false);

      service.grant('reports:export');
      expect(canAccessEither()).toBe(true);

      service.clear();
      expect(canAccessEither()).toBe(false);
    });

    it("should default to 'all' strategy when omitted", () => {
      const checkSignal = service.check({
        permissions: ['p1', 'p2'],
      });

      service.set(['p1']);
      expect(checkSignal()).toBe(false);

      service.grant('p2');
      expect(checkSignal()).toBe(true);
    });

    it('should evaluate checkResult signal with structured details', () => {
      const resultSignal = service.checkResult({
        permissions: ['p1', 'p2'],
        strategy: 'all',
      });

      service.set(['p1']);
      const res1 = resultSignal();
      expect(res1.granted).toBe(false);
      expect(res1.reasonCode).toBe('MISSING_PERMISSIONS');
      expect(res1.missing).toEqual(['p2']);

      service.grant('p2');
      const res2 = resultSignal();
      expect(res2.granted).toBe(true);
      expect(res2.reasonCode).toBe('ACCESS_GRANTED');
      expect(res2.missing).toEqual([]);
    });

    it('should evaluate immediate checks via checkImmediate', () => {
      service.set(['reports:view']);

      const immediatePass = service.checkImmediate({ permissions: 'reports:view' });
      expect(immediatePass.granted).toBe(true);

      const immediateFail = service.checkImmediate({ permissions: 'users:manage' });
      expect(immediateFail.granted).toBe(false);
      expect(immediateFail.missing).toEqual(['users:manage']);
    });

    it('should simulate hypothetical permission checks without altering store state', () => {
      service.set(['active:token']);

      const simResult = service.simulate(['hypothetical:read'], {
        permissions: ['hypothetical:read', 'hypothetical:write'],
        strategy: 'all',
      });

      expect(simResult.granted).toBe(false);
      expect(simResult.missing).toEqual(['hypothetical:write']);
      expect(simResult.reasonCode).toBe('MISSING_PERMISSIONS');

      // Crucial: verify that the live store was untouched
      expect(service.has('active:token')()).toBe(true);
      expect(service.has('hypothetical:read')()).toBe(false);
      expect(service.has('hypothetical:write')()).toBe(false);
      expect(Array.from(service.snapshot())).toEqual(['active:token']);
    });
  });

  describe('State management & immutability', () => {
    it('should clear all permissions on logout', () => {
      service.set(['reports:view', 'reports:export']);
      expect(service.has('reports:view')()).toBe(true);

      service.clear();
      expect(service.has('reports:view')()).toBe(false);
      expect(service.snapshot().size).toBe(0);
    });

    it('should return an immutable snapshot defending against mutation and prototype calls', () => {
      service.set(['token:1']);
      const snapshot = service.snapshot();

      expect(() => (snapshot as unknown as { add: (t: string) => void }).add('token:2')).toThrow(
        TypeError
      );
      expect(() => Set.prototype.add.call(snapshot, 'token:2')).toThrow(TypeError);
      expect(service.has('token:2')()).toBe(false);
    });

    it('should handle empty collections and reject invalid inputs at compile time and runtime', () => {
      service.set([]);
      expect(service.snapshot().size).toBe(0);
      expect(service.check({ permissions: [], strategy: 'all' })()).toBe(false);
      expect(service.check({ permissions: [], strategy: 'any' })()).toBe(false);

      // @ts-expect-error compile-time check: PermissionCheck requires permissions field
      expect(service.check({ perms: ['reports:view'] })()).toBe(false);
      // @ts-expect-error compile-time check: checkImmediate rejects bare token strings
      expect(service.checkImmediate('reports:view').granted).toBe(false);
      // @ts-expect-error compile-time check: set rejects numeric inputs
      expect(() => service.set(123)).toThrow(TypeError);
      expect(() => service.grant(null as unknown as string)).toThrow(TypeError);
      expect(() => service.setRoles(undefined as unknown as string)).toThrow(TypeError);
      expect(service.check({ permissions: 'reports:view' } satisfies PermissionCheck)()).toBe(false);
    });
  });

  describe('Asynchronous permission hydration (provideAppInitializer)', () => {
    it('hydrates roles and direct permissions before ApplicationInitStatus resolves and resets on clear()', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({
            roleMap: {
              Auditor: ['reports:view', 'audit:read'],
            },
          }),
          provideAppInitializer(async () => {
            const accessLens = inject(AccessLensService);
            await Promise.resolve();
            accessLens.setRoles(['Auditor']);
            accessLens.set(['employees:view']);
          }),
        ],
      });

      const initStatus = TestBed.inject(ApplicationInitStatus);
      await initStatus.donePromise;

      const hydratedService = TestBed.inject(AccessLensService);
      const canAudit = hydratedService.has('audit:read');
      const canViewEmployees = hydratedService.has('employees:view');

      expect(canAudit()).toBe(true);
      expect(canViewEmployees()).toBe(true);

      hydratedService.clear();
      expect(canAudit()).toBe(false);
      expect(canViewEmployees()).toBe(false);
    });

    it('fails closed when async session hydration rejects', async () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({
            roleMap: {
              Admin: ['users:manage'],
            },
          }),
          provideAppInitializer(async () => {
            const accessLens = inject(AccessLensService);
            try {
              await Promise.reject(new Error('Network unavailable'));
            } catch {
              accessLens.clear();
            }
          }),
        ],
      });

      const initStatus = TestBed.inject(ApplicationInitStatus);
      await initStatus.donePromise;

      const hydratedService = TestBed.inject(AccessLensService);
      expect(hydratedService.has('users:manage')()).toBe(false);
      expect(hydratedService.snapshot().size).toBe(0);
      expect(hydratedService.rolesSnapshot().size).toBe(0);
    });
  });
});
