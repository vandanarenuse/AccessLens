import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { AccessDeniedDiagnosticEvent } from './config/accesslens-config';
import { PermissionCheck } from './types/permission-types';
import {
  AccessLensTestHarness,
  createAccessLensTestHarness,
  provideAccessLensTesting,
} from './testing';
import { AccessLensService } from './services/accesslens.service';

describe('provideAccessLensTesting & AccessLensTestHarness (Consumer Testing Utilities)', () => {
  it('initializes the store with pre-seeded permissions', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting(['employees:view', 'reports:view']),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.has('employees:view')()).toBe(true);
    expect(service.has('reports:view')()).toBe(true);
    expect(service.has('users:manage')()).toBe(false);
    expect(Array.from(service.snapshot())).toEqual(['employees:view', 'reports:view']);
  });

  it('handles a single permission token string input', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting('users:manage'),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.has('users:manage')()).toBe(true);
  });

  it('initializes empty when no permissions are provided', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting([]),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.snapshot().size).toBe(0);
    expect(service.has('reports:view')()).toBe(false);
  });

  it('allows runtime grant, revoke, and clear in test scenarios', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting(['employees:view']),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.has('employees:view')()).toBe(true);

    service.grant('employees:edit');
    expect(service.has('employees:edit')()).toBe(true);

    service.revoke('employees:view');
    expect(service.has('employees:view')()).toBe(false);

    service.clear();
    expect(service.snapshot().size).toBe(0);
  });

  it('evaluates ANY and ALL strategies accurately in test setups', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting(['reports:view']),
      ],
    });

    const service = TestBed.inject(AccessLensService);

    expect(service.check({
      permissions: ['reports:view', 'reports:export'],
      strategy: 'all',
    })()).toBe(false);

    expect(service.check({
      permissions: ['reports:view', 'reports:export'],
      strategy: 'any',
    })()).toBe(true);
  });

  it('fails closed safely on invalid configuration in test setups', () => {
    TestBed.configureTestingModule({
      providers: [
        provideAccessLensTesting(['reports:view']),
      ],
    });

    const service = TestBed.inject(AccessLensService);
    expect(service.check(null as unknown as PermissionCheck)()).toBe(false);
    expect(service.check({ permissions: [] })()).toBe(false);
  });

  describe('AccessLensTestHarness & createAccessLensTestHarness()', () => {
    it('throws a clear error when called outside an Angular injection context', () => {
      expect(() => createAccessLensTestHarness()).toThrowError(
        /must be called within an Angular injection context/i
      );
    });

    it('shares the active production PermissionStore with AccessLensService', () => {
      TestBed.configureTestingModule({
        providers: [provideAccessLensTesting(['employees:view'])],
      });

      const harness: AccessLensTestHarness = TestBed.runInInjectionContext(() =>
        createAccessLensTestHarness()
      );
      const service = TestBed.inject(AccessLensService);

      expect(harness.has('employees:view')).toBe(true);
      expect(service.has('employees:view')()).toBe(true);

      // Mutating via harness is immediately observable through AccessLensService signals
      harness.grant('reports:export');
      expect(service.has('reports:export')()).toBe(true);

      // Mutating via service is immediately observable through harness
      service.revoke('employees:view');
      expect(harness.has('employees:view')).toBe(false);
    });

    it('supports grant, revoke, setPermissions, clear, and repeated grants/revocations', () => {
      TestBed.configureTestingModule({
        providers: [provideAccessLensTesting([])],
      });

      const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());

      harness.grant('a:read');
      harness.grant('a:read'); // repeated grant
      expect(harness.has('a:read')).toBe(true);

      harness.revoke('a:read');
      harness.revoke('a:read'); // repeated revoke
      expect(harness.has('a:read')).toBe(false);

      harness.setPermissions(['b:read', 'b:write']);
      expect(harness.has('b:read')).toBe(true);
      expect(harness.has('b:write')).toBe(true);

      harness.clear();
      expect(harness.has('b:read')).toBe(false);
      expect(harness.has('b:write')).toBe(false);
    });

    it('evaluates all/any checks and returns frozen EvaluationResult with matched & missing', () => {
      TestBed.configureTestingModule({
        providers: [provideAccessLensTesting(['reports:view', 'employees:view'])],
      });

      const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());

      expect(
        harness.check({ permissions: ['reports:view', 'reports:export'], strategy: 'all' })
      ).toBe(false);
      expect(
        harness.check({ permissions: ['reports:view', 'reports:export'], strategy: 'any' })
      ).toBe(true);

      const res = harness.checkResult({
        permissions: ['reports:view', 'reports:export', 'employees:view'],
        strategy: 'any',
      });
      expect(res.granted).toBe(true);
      expect(res.reasonCode).toBe('ACCESS_GRANTED');
      expect(res.matched).toEqual(['reports:view', 'employees:view']);
      expect(res.missing).toEqual(['reports:export']);
      expect(Object.isFrozen(res.matched)).toBe(true);
      expect(Object.isFrozen(res.missing)).toBe(true);
    });

    it('validates invalid token inputs via store validation', () => {
      TestBed.configureTestingModule({
        providers: [provideAccessLensTesting([])],
      });

      const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
      expect(() => harness.grant('')).toThrow(TypeError);
      expect(() => harness.setPermissions(['   '])).toThrow(TypeError);
    });

    it('supports optional AccessLensConfig in provideAccessLensTesting without leaking across TestBed environments', () => {
      const eventsA: AccessDeniedDiagnosticEvent[] = [];
      TestBed.configureTestingModule({
        providers: [
          provideAccessLensTesting(['reports:view'], {
            enableDevLogging: false,
            onAccessDenied: (e) => eventsA.push(e),
          }),
        ],
      });

      const serviceA = TestBed.inject(AccessLensService);
      serviceA.checkImmediate({ permissions: 'users:manage' });
      expect(eventsA).toHaveLength(1);

      // Reset TestBed and configure an independent environment with no diagnostics callback
      TestBed.resetTestingModule();
      const eventsB = vi.fn();
      TestBed.configureTestingModule({
        providers: [provideAccessLensTesting([])],
      });

      const serviceB = TestBed.inject(AccessLensService);
      serviceB.checkImmediate({ permissions: 'users:manage' });
      expect(eventsA).toHaveLength(1);
      expect(eventsB).not.toHaveBeenCalled();
      expect(serviceB.has('reports:view')()).toBe(false);
    });

    it('supports role resolution mutations through AccessLensTestHarness', () => {
      TestBed.configureTestingModule({
        providers: [
          provideAccessLensTesting([], {
            roleMap: {
              Admin: ['users:manage', 'reports:view'],
              Viewer: ['reports:view'],
            },
          }),
        ],
      });

      const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
      harness.setRoles('Viewer');
      expect(harness.has('reports:view')).toBe(true);
      expect(harness.has('users:manage')).toBe(false);

      harness.grantRole('Admin');
      expect(harness.has('users:manage')).toBe(true);

      harness.revokeRole('Admin');
      expect(harness.has('users:manage')).toBe(false);
      expect(harness.has('reports:view')).toBe(true);

      harness.clearRoles();
      expect(harness.has('reports:view')).toBe(false);
    });

    it('seeds initialRoles without explicit permissions and supports runtime mutations', () => {
      TestBed.configureTestingModule({
        providers: [
          provideAccessLensTesting([], {
            roleMap: {
              Manager: ['employees:view', 'reports:view'],
              Admin: ['users:manage'],
            },
            initialRoles: 'Manager',
          }),
        ],
      });

      const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
      expect(harness.has('employees:view')).toBe(true);
      expect(harness.has('reports:view')).toBe(true);
      expect(harness.has('users:manage')).toBe(false);

      harness.grantRole('Admin');
      expect(harness.has('users:manage')).toBe(true);

      harness.revoke('employees:view');
      expect(harness.has('employees:view')).toBe(true); // preserved by Manager role

      harness.revokeRole('Manager');
      expect(harness.has('employees:view')).toBe(false);
      expect(harness.has('users:manage')).toBe(true);
    });

    it('combines initialRoles with initialPermissions as a union and isolates across TestBed resets', () => {
      TestBed.configureTestingModule({
        providers: [
          provideAccessLensTesting(['billing:export'], {
            roleMap: {
              Viewer: ['reports:view'],
            },
            initialRoles: ['Viewer'],
          }),
        ],
      });

      const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
      expect(harness.has('billing:export')).toBe(true);
      expect(harness.has('reports:view')).toBe(true);

      harness.clearRoles();
      expect(harness.has('reports:view')).toBe(false);
      expect(harness.has('billing:export')).toBe(true);

      harness.clear();
      expect(harness.has('billing:export')).toBe(false);

      // Reset TestBed and verify clean isolation with empty initialRoles
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideAccessLensTesting([], {
            roleMap: { Viewer: ['reports:view'] },
            initialRoles: [],
          }),
        ],
      });

      const isolated = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
      expect(isolated.has('reports:view')).toBe(false);
      expect(isolated.has('billing:export')).toBe(false);
    });

    it('fails closed for unknown initialRoles or invalid roleMap and rejects reserved role names', () => {
      TestBed.configureTestingModule({
        providers: [
          provideAccessLensTesting(['direct:perm'], {
            roleMap: { Viewer: ['reports:view'] },
            initialRoles: ['UnknownRole'],
          }),
        ],
      });

      const harness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
      expect(harness.has('direct:perm')).toBe(true);
      expect(harness.has('reports:view')).toBe(false);

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideAccessLensTesting([], {
            roleMap: { __proto__: ['users:manage'] },
            initialRoles: ['Viewer'],
          }),
        ],
      });
      const invalidMapHarness = TestBed.runInInjectionContext(() => createAccessLensTestHarness());
      expect(invalidMapHarness.has('users:manage')).toBe(false);

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideAccessLensTesting([], {
            roleMap: { Admin: ['users:manage'] },
            initialRoles: ['__proto__'],
          }),
        ],
      });
      expect(() => TestBed.inject(AccessLensService)).toThrow(TypeError);
    });
  });
});
