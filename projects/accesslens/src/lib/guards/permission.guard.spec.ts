import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  RedirectCommand,
  Router,
  RouterStateSnapshot,
} from '@angular/router';
import { describe, expect, it, beforeEach } from 'vitest';
import { permissionGuard, RoutePermissionConfig } from './permission.guard';
import { PermissionStore } from '../store/permission-store';
import { provideAccessLens } from '../config/accesslens-config';

describe('permissionGuard (Functional Route Guard)', () => {
  let store: PermissionStore;
  let router: Router;

  const createMockRoute = (): ActivatedRouteSnapshot => ({} as ActivatedRouteSnapshot);
  const createMockState = (url: string): RouterStateSnapshot => ({ url } as RouterStateSnapshot);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PermissionStore, provideRouter([])],
    });

    store = TestBed.inject(PermissionStore);
    router = TestBed.inject(Router);
    store.clear();
  });

  describe('Authorization checks', () => {
    it('should allow navigation when required permissions are held', () => {
      store.grant('admin:dashboard');

      const guard = permissionGuard({ permissions: 'admin:dashboard' });
      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );

      expect(result).toBe(true);
    });

    it('should deny navigation (return false) when permissions are missing and no redirect is set', () => {
      const guard = permissionGuard({ permissions: 'admin:dashboard' });
      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );

      expect(result).toBe(false);
    });

    it("should allow navigation under 'any' strategy with partial match", () => {
      store.grant('reports:view');

      const guard = permissionGuard({
        permissions: ['reports:view', 'admin:access'],
        strategy: 'any',
      });
      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/reports'))
      );

      expect(result).toBe(true);
    });

    it("should deny navigation under 'all' strategy when only some permissions are held", () => {
      store.grant('reports:view');

      const guard = permissionGuard({
        permissions: ['reports:view', 'admin:access'],
        strategy: 'all',
      });
      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/reports'))
      );

      expect(result).toBe(false);
    });
  });

  describe('Redirection behavior', () => {
    it('should return a RedirectCommand pointing to the configured redirect route', () => {
      const guard = permissionGuard({
        permissions: 'admin:dashboard',
        redirectTo: '/unauthorized',
      });

      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );

      expect(result instanceof RedirectCommand).toBe(true);
      const redirect = result as RedirectCommand;
      expect(redirect.redirectTo.toString()).toBe('/unauthorized');
    });

    it('should configure replaceUrl and skipLocationChange options on RedirectCommand', () => {
      const guard = permissionGuard({
        permissions: 'admin:dashboard',
        redirectTo: '/forbidden',
        replaceUrl: false,
        skipLocationChange: true,
      });

      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );

      expect(result instanceof RedirectCommand).toBe(true);
      const redirect = result as RedirectCommand;
      expect(redirect.redirectTo.toString()).toBe('/forbidden');
      expect(redirect.navigationBehaviorOptions?.replaceUrl).toBe(false);
      expect(redirect.navigationBehaviorOptions?.skipLocationChange).toBe(true);
    });

    it('should prevent redirect loops when already on the redirect destination URL', () => {
      const guard = permissionGuard({
        permissions: 'admin:dashboard',
        redirectTo: '/unauthorized',
      });

      // Target state URL is already '/unauthorized'
      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/unauthorized'))
      );

      // Must abort (false) to prevent infinite loops
      expect(result).toBe(false);
    });

    it('should prevent redirect loops when current URL matches redirect target with query params or fragments', () => {
      const guard = permissionGuard({
        permissions: 'admin:dashboard',
        redirectTo: '/unauthorized',
      });

      const withQuery = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/unauthorized?from=admin'))
      );
      expect(withQuery).toBe(false);

      const withFragment = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/unauthorized#details'))
      );
      expect(withFragment).toBe(false);
    });

    it('should support array-based redirect targets and still prevent self-redirect loops', () => {
      const guard = permissionGuard({
        permissions: 'admin:dashboard',
        redirectTo: ['/unauthorized'],
      });

      const redirectRes = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );
      expect(redirectRes instanceof RedirectCommand).toBe(true);

      const loopRes = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/unauthorized'))
      );
      expect(loopRes).toBe(false);
    });
  });

  describe('Fail-closed edge cases', () => {
    it('should deny navigation when requested permissions are empty', () => {
      store.grant('admin:dashboard');

      const guard = permissionGuard({ permissions: [] });
      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );

      expect(result).toBe(false);
    });

    it('should deny navigation when requested permission is whitespace-only', () => {
      store.grant('admin:dashboard');

      const guard = permissionGuard({ permissions: '   ' });
      const result = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );

      expect(result).toBe(false);
    });

    it('should fail closed when guard config is null or undefined', () => {
      const guardNull = permissionGuard(null as unknown as RoutePermissionConfig);
      const resultNull = TestBed.runInInjectionContext(() =>
        guardNull(createMockRoute(), createMockState('/admin'))
      );
      expect(resultNull).toBe(false);

      const guardUndefined = permissionGuard(undefined as unknown as RoutePermissionConfig);
      const resultUndefined = TestBed.runInInjectionContext(() =>
        guardUndefined(createMockRoute(), createMockState('/admin'))
      );
      expect(resultUndefined).toBe(false);
    });

    it('should fail closed without redirecting if redirectTo is empty string or empty array', () => {
      const guardEmptyStr = permissionGuard({
        permissions: 'admin:dashboard',
        redirectTo: '',
      });
      const resultStr = TestBed.runInInjectionContext(() =>
        guardEmptyStr(createMockRoute(), createMockState('/admin'))
      );
      expect(resultStr).toBe(false);

      const guardEmptyArr = permissionGuard({
        permissions: 'admin:dashboard',
        redirectTo: [],
      });
      const resultArr = TestBed.runInInjectionContext(() =>
        guardEmptyArr(createMockRoute(), createMockState('/admin'))
      );
      expect(resultArr).toBe(false);
    });

    it('should reflect runtime permission changes immediately on subsequent navigations', () => {
      const guard = permissionGuard({ permissions: 'reports:export' });

      // First navigation: denied
      expect(
        TestBed.runInInjectionContext(() =>
          guard(createMockRoute(), createMockState('/reports'))
        )
      ).toBe(false);

      // Grant permission
      store.grant('reports:export');

      // Second navigation: allowed
      expect(
        TestBed.runInInjectionContext(() =>
          guard(createMockRoute(), createMockState('/reports'))
        )
      ).toBe(true);

      // Revoke permission
      store.revoke('reports:export');

      // Third navigation: denied again
      expect(
        TestBed.runInInjectionContext(() =>
          guard(createMockRoute(), createMockState('/reports'))
        )
      ).toBe(false);
    });

    it('updates route guard decisions reactively when roles are set, revoked, or cleared', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideAccessLens({
            roleMap: {
              Admin: ['users:manage'],
              Viewer: ['reports:view'],
            },
          }),
        ],
      });

      const roleStore = TestBed.inject(PermissionStore);
      const guard = permissionGuard({ permissions: 'users:manage', redirectTo: '/unauthorized' });

      roleStore.setRoles(['Viewer']);
      const deniedResult = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );
      expect(deniedResult).toBeInstanceOf(RedirectCommand);

      roleStore.grantRole('Admin');
      expect(
        TestBed.runInInjectionContext(() => guard(createMockRoute(), createMockState('/admin')))
      ).toBe(true);

      roleStore.clear();
      const afterLogout = TestBed.runInInjectionContext(() =>
        guard(createMockRoute(), createMockState('/admin'))
      );
      expect(afterLogout).toBeInstanceOf(RedirectCommand);
    });
  });
});
