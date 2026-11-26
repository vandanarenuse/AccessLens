import { EnvironmentProviders, inject, makeEnvironmentProviders, provideEnvironmentInitializer } from '@angular/core';
import { PermissionStore } from './store/permission-store';
import { AccessLensService } from './services/accesslens.service';
import { PermissionToken } from './types/permission-types';

/**
 * Configures AccessLens for testing in Angular `TestBed`.
 *
 * Pre-populates the in-memory `PermissionStore` with the provided initial permissions,
 * providing clean test setup without exposing internal state manipulation.
 *
 * @param initialPermissions Optional initial permission tokens to seed the store with.
 * @returns Angular EnvironmentProviders for TestBed.configureTestingModule({ providers: [...] })
 *
 * @example
 * ```typescript
 * await TestBed.configureTestingModule({
 *   imports: [UserProfileComponent],
 *   providers: [
 *     provideAccessLensTesting(['employees:view', 'employees:edit'])
 *   ]
 * }).compileComponents();
 * ```
 */
export function provideAccessLensTesting(
  initialPermissions: readonly PermissionToken[] | PermissionToken = []
): EnvironmentProviders {
  return makeEnvironmentProviders([
    PermissionStore,
    AccessLensService,
    provideEnvironmentInitializer(() => {
      const store = inject(PermissionStore);
      if (typeof initialPermissions === 'string' && initialPermissions.trim().length > 0) {
        store.set([initialPermissions.trim()]);
      } else if (Array.isArray(initialPermissions) && initialPermissions.length > 0) {
        store.set(initialPermissions);
      } else {
        store.clear();
      }
    }),
  ]);
}
