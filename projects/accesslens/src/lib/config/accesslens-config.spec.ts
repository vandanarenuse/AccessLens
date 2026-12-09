import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  RouterStateSnapshot,
} from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ACCESS_LENS_CONFIG,
  ACCESS_LENS_DEV_MODE,
  AccessDeniedDiagnosticEvent,
  provideAccessLens,
} from './accesslens-config';
import { HasPermissionDirective } from '../directives/has-permission.directive';
import { permissionGuard, RoutePermissionConfig } from '../guards/permission.guard';
import { AccessLensService } from '../services/accesslens.service';
import { PermissionStore } from '../store/permission-store';

@Component({
  standalone: true,
  imports: [HasPermissionDirective],
  template: `
    <div *hasPermission="required(); strategy: strategy(); else deniedTpl" id="allowed">Allowed</div>
    <ng-template #deniedTpl><span id="denied">Denied</span></ng-template>
  `,
})
class DiagnosticDirectiveHostComponent {
  readonly required = signal<string | string[] | null | undefined>(['reports:view', 'reports:export']);
  readonly strategy = signal<'all' | 'any'>('all');
}

describe('AccessLensConfig & Safe Diagnostics', () => {
  const createMockRoute = (): ActivatedRouteSnapshot => ({} as ActivatedRouteSnapshot);
  const createMockState = (url: string): RouterStateSnapshot => ({ url } as RouterStateSnapshot);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Provider & default configuration', () => {
    it('provides safe defaults when no provideAccessLens() provider is registered', () => {
      TestBed.configureTestingModule({});
      const config = TestBed.inject(ACCESS_LENS_CONFIG);

      expect(config.enableDevLogging).toBe(false);
      expect(config.onAccessDenied).toBeUndefined();
    });

    it('registers explicit configuration via provideAccessLens()', () => {
      const callback = vi.fn();
      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({
            enableDevLogging: true,
            onAccessDenied: callback,
          }),
        ],
      });

      const config = TestBed.inject(ACCESS_LENS_CONFIG);
      expect(config.enableDevLogging).toBe(true);
      expect(config.onAccessDenied).toBe(callback);
    });
  });

  describe('Dev logging & production callback behavior', () => {
    it('does not log to console by default even in dev mode', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      TestBed.configureTestingModule({
        providers: [{ provide: ACCESS_LENS_DEV_MODE, useValue: () => true }],
      });

      const service = TestBed.inject(AccessLensService);
      service.checkImmediate({ permissions: 'secret:token' });

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('logs safe metadata to console only when enableDevLogging is true AND dev mode is true', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({ enableDevLogging: true }),
          { provide: ACCESS_LENS_DEV_MODE, useValue: () => true },
        ],
      });

      const service = TestBed.inject(AccessLensService);
      service.checkImmediate({ permissions: ['secret:alpha', 'secret:beta'], strategy: 'all' });

      expect(warnSpy).toHaveBeenCalledTimes(1);
      const loggedMessage = String(warnSpy.mock.calls[0][0]);
      expect(loggedMessage).toContain('reasonCode=MISSING_PERMISSIONS');
      expect(loggedMessage).toContain('missingCount=2');
      expect(loggedMessage).toContain('matchedCount=0');
      // Never expose permission token names in logs
      expect(loggedMessage).not.toContain('secret:alpha');
      expect(loggedMessage).not.toContain('secret:beta');
    });

    it('suppresses console logging when dev mode is false even if enableDevLogging is true, while still invoking onAccessDenied', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const events: AccessDeniedDiagnosticEvent[] = [];

      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({
            enableDevLogging: true,
            onAccessDenied: (e) => events.push(e),
          }),
          { provide: ACCESS_LENS_DEV_MODE, useValue: () => false },
        ],
      });

      const service = TestBed.inject(AccessLensService);
      service.checkImmediate({ permissions: 'users:manage' });

      expect(warnSpy).not.toHaveBeenCalled();
      expect(events).toHaveLength(1);
      expect(events[0]).toEqual({
        source: 'service',
        reasonCode: 'MISSING_PERMISSIONS',
        strategy: 'all',
        missingCount: 1,
        matchedCount: 0,
      });
    });

    it('isolates exceptions thrown by onAccessDenied without breaking checks or logging error details', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({
            enableDevLogging: false,
            onAccessDenied: () => {
              throw new Error('Sensitive callback failure: secret-pii');
            },
          }),
          provideRouter([]),
        ],
      });

      const service = TestBed.inject(AccessLensService);
      const res = service.checkImmediate({ permissions: 'users:manage' });
      expect(res.granted).toBe(false);
      expect(res.reasonCode).toBe('MISSING_PERMISSIONS');

      const guard = permissionGuard({ permissions: 'users:manage' });
      const guardRes = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );
      expect(guardRes).toBe(false);

      expect(warnSpy).not.toHaveBeenCalled();
      expect(errorSpy).not.toHaveBeenCalled();
    });
  });

  describe('Boundary integration & duplicate suppression', () => {
    it('emits directive denial once for unchanged denied state and re-emits after grant/revoke cycle', () => {
      const events: AccessDeniedDiagnosticEvent[] = [];

      TestBed.configureTestingModule({
        imports: [DiagnosticDirectiveHostComponent],
        providers: [
          provideAccessLens({ onAccessDenied: (e) => events.push(e) }),
        ],
      });

      const store = TestBed.inject(PermissionStore);
      store.set(['reports:view']);

      const fixture = TestBed.createComponent(DiagnosticDirectiveHostComponent);
      fixture.detectChanges();

      expect(events).toHaveLength(1);
      expect(events[0]).toEqual({
        source: 'directive',
        reasonCode: 'MISSING_PERMISSIONS',
        strategy: 'all',
        missingCount: 1,
        matchedCount: 1,
      });
      // Ensure zero sensitive tokens on event object
      expect(JSON.stringify(events[0])).not.toContain('reports:view');
      expect(JSON.stringify(events[0])).not.toContain('reports:export');

      // Repeated change detection cycles must NOT emit duplicate denials
      fixture.detectChanges();
      fixture.detectChanges();
      expect(events).toHaveLength(1);

      // Grant missing permission -> allowed (no denial event)
      store.grant('reports:export');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#allowed')).not.toBeNull();
      expect(events).toHaveLength(1);

      // Revoke permission -> transitions back to denied -> emits once
      store.revoke('reports:export');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#denied')).not.toBeNull();
      expect(events).toHaveLength(2);
    });

    it('emits distinct denial events when directive input changes between different denied permissions with identical metadata', () => {
      const events: AccessDeniedDiagnosticEvent[] = [];

      TestBed.configureTestingModule({
        imports: [DiagnosticDirectiveHostComponent],
        providers: [
          provideAccessLens({ onAccessDenied: (e) => events.push(e) }),
        ],
      });

      const store = TestBed.inject(PermissionStore);
      store.set(['employees:view']);

      const fixture = TestBed.createComponent(DiagnosticDirectiveHostComponent);
      fixture.componentInstance.required.set(['reports:export']);
      fixture.detectChanges();
      expect(events).toHaveLength(1);
      expect(events[0]).toEqual({
        source: 'directive',
        reasonCode: 'MISSING_PERMISSIONS',
        strategy: 'all',
        missingCount: 1,
        matchedCount: 0,
      });

      // Change to a different denied permission with identical metadata (1 missing, 0 matched, all)
      fixture.componentInstance.required.set(['users:manage']);
      fixture.detectChanges();
      expect(events).toHaveLength(2);
      expect(events[1]).toEqual({
        source: 'directive',
        reasonCode: 'MISSING_PERMISSIONS',
        strategy: 'all',
        missingCount: 1,
        matchedCount: 0,
      });

      // Repeated evaluation of the same denied permission must remain suppressed
      fixture.detectChanges();
      expect(events).toHaveLength(2);

      // Granting the permission resets denial state; revoking emits again
      store.grant('users:manage');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#allowed')).not.toBeNull();
      expect(events).toHaveLength(2);

      store.revoke('users:manage');
      fixture.detectChanges();
      expect(events).toHaveLength(3);
    });

    it('reports MALFORMED_CHECK for null or undefined directive inputs and renders fallback safely', () => {
      const events: AccessDeniedDiagnosticEvent[] = [];

      TestBed.configureTestingModule({
        imports: [DiagnosticDirectiveHostComponent],
        providers: [
          provideAccessLens({ onAccessDenied: (e) => events.push(e) }),
        ],
      });

      const fixture = TestBed.createComponent(DiagnosticDirectiveHostComponent);
      fixture.componentInstance.required.set(null);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('#allowed')).toBeNull();
      expect(fixture.nativeElement.querySelector('#denied')).not.toBeNull();
      expect(events).toHaveLength(1);
      expect(events[0].source).toBe('directive');
      expect(events[0].reasonCode).toBe('MALFORMED_CHECK');

      fixture.componentInstance.required.set(undefined);
      fixture.detectChanges();
      // Different invalid input (null -> undefined) emits distinct MALFORMED_CHECK event
      expect(events).toHaveLength(2);

      // Empty string vs whitespace-only string are distinct invalid inputs
      fixture.componentInstance.required.set('');
      fixture.detectChanges();
      expect(events).toHaveLength(3);
      expect(events[2].reasonCode).toBe('INVALID_TOKEN');

      fixture.componentInstance.required.set('   ');
      fixture.detectChanges();
      expect(events).toHaveLength(4);
      expect(events[3].reasonCode).toBe('INVALID_TOKEN');

      // Repeated identical whitespace string remains suppressed
      fixture.detectChanges();
      expect(events).toHaveLength(4);
    });

    it('reports guard denial exactly once per denied navigation check (including malformed guard config)', () => {
      const events: AccessDeniedDiagnosticEvent[] = [];

      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({ onAccessDenied: (e) => events.push(e) }),
          provideRouter([]),
        ],
      });

      const store = TestBed.inject(PermissionStore);
      store.clear();

      const guard = permissionGuard({ permissions: ['users:manage'], redirectTo: '/unauthorized' });
      TestBed.runInInjectionContext(() => guard(createMockRoute(), createMockState('/admin')));

      expect(events).toHaveLength(1);
      expect(events[0]).toEqual({
        source: 'guard',
        reasonCode: 'MISSING_PERMISSIONS',
        strategy: 'all',
        missingCount: 1,
        matchedCount: 0,
      });

      const malformedGuard = permissionGuard(null as unknown as RoutePermissionConfig);
      TestBed.runInInjectionContext(() => malformedGuard(createMockRoute(), createMockState('/admin')));

      expect(events).toHaveLength(2);
      expect(events[1].source).toBe('guard');
      expect(events[1].reasonCode).toBe('MALFORMED_CHECK');
    });

    it('does not emit denial events for allowed checks, reactive reads, or simulations', () => {
      const events: AccessDeniedDiagnosticEvent[] = [];

      TestBed.configureTestingModule({
        providers: [
          provideAccessLens({ enableDevLogging: true, onAccessDenied: (e) => events.push(e) }),
          provideRouter([]),
        ],
      });

      const service = TestBed.inject(AccessLensService);
      service.set(['reports:view', 'users:manage']);

      // Allowed imperative check
      expect(service.checkImmediate({ permissions: 'reports:view' }).granted).toBe(true);

      // Allowed guard check
      const guard = permissionGuard({ permissions: 'users:manage' });
      expect(
        TestBed.runInInjectionContext(() => guard(createMockRoute(), createMockState('/admin')))
      ).toBe(true);

      // Reactive reads (even when false!) must remain pure with zero diagnostic side effects
      expect(service.has('missing:perm')()).toBe(false);
      expect(service.check({ permissions: ['missing:perm'] })()).toBe(false);
      expect(service.checkResult({ permissions: ['missing:perm'] })().granted).toBe(false);

      // Simulation (even when denied!) must remain pure with zero diagnostic side effects
      expect(service.simulate([], { permissions: ['missing:perm'] }).granted).toBe(false);

      expect(events).toHaveLength(0);
    });
  });
});
