import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, expect, it, beforeEach } from 'vitest';
import { App } from './app';
import {
  ADMIN_PROFILE,
  ANONYMOUS_PROFILE,
  CONFIGURATION_A,
  CONFIGURATION_B,
  DEMO_ROLE_MAP,
  STAFF_PROFILE,
} from './configs/permission-configs';
import { AccessLensService, provideAccessLens } from 'accesslens';
import { routes } from './app.routes';

describe('App (Demo Application Root & Route Protection)', () => {
  let fixture: ComponentFixture<App>;
  let app: App;
  let service: AccessLensService;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), AccessLensService],
    }).compileComponents();

    service = TestBed.inject(AccessLensService);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(App);
    app = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the demo app with default Staff profile', () => {
    expect(app).toBeTruthy();
    expect(app['activeProfile']().id).toBe('staff');
    expect(service.snapshot().has('employees:view')).toBe(true);
    expect(service.snapshot().has('reports:view')).toBe(true);
    expect(service.snapshot().has('employees:create')).toBe(false);
    expect(service.snapshot().has('reports:export')).toBe(false);
  });

  it('should switch profiles to Admin and update in-memory permissions', () => {
    app['selectProfile'](ADMIN_PROFILE);
    fixture.detectChanges();

    expect(app['activeProfile']().id).toBe('admin');
    expect(service.snapshot().has('employees:view')).toBe(true);
    expect(service.snapshot().has('employees:create')).toBe(true);
    expect(service.snapshot().has('employees:edit')).toBe(true);
    expect(service.snapshot().has('employees:delete')).toBe(true);
    expect(service.snapshot().has('reports:view')).toBe(true);
    expect(service.snapshot().has('reports:export')).toBe(true);
    expect(service.snapshot().has('users:manage')).toBe(true);
    expect(service.snapshot().has('settings:write')).toBe(true);
  });

  it('should switch profile to Anonymous and clear permissions', () => {
    app['selectProfile'](ANONYMOUS_PROFILE);
    fixture.detectChanges();

    expect(app['activeProfile']().id).toBe('anonymous');
    expect(service.snapshot().size).toBe(0);
  });

  it('should render the top branding and navigation', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent?.trim()).toBe('Admina');
    expect(compiled.querySelector('.security-notice-bar')?.textContent).toContain(
      'Frontend permission management enhances user experience'
    );
  });

  // Case 1: Staff cannot access /admin
  it('Case 1: Staff cannot access /admin and redirects to /unauthorized', async () => {
    app['selectProfile'](STAFF_PROFILE);
    fixture.detectChanges();

    await router.navigateByUrl('/admin');
    fixture.detectChanges();

    expect(router.url).toBe('/unauthorized');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Access Denied: Authorization Required');
  });

  // Case 2: Admin can access /admin when users:manage is granted
  it('Case 2: Admin can access /admin when users:manage is granted', async () => {
    app['selectProfile'](ADMIN_PROFILE);
    fixture.detectChanges();

    const navigationResult = await router.navigateByUrl('/admin');
    fixture.detectChanges();

    expect(navigationResult).toBe(true);
    expect(router.url).toBe('/admin');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('User Administration & System Configuration');
  });

  // Case 3: Switching from Staff to Admin while on /unauthorized, then clicking Admin Area (Protected), successfully opens /admin
  it('Case 3: Switching from Staff to Admin while on /unauthorized retains /unauthorized until navigating to /admin', async () => {
    // 1. Staff is redirected to /unauthorized when attempting /admin
    app['selectProfile'](STAFF_PROFILE);
    fixture.detectChanges();
    await router.navigateByUrl('/admin');
    fixture.detectChanges();
    expect(router.url).toBe('/unauthorized');
    expect(fixture.nativeElement.textContent).toContain('Access Denied: Authorization Required');

    // 2. Switch to Admin profile while on /unauthorized
    app['selectProfile'](ADMIN_PROFILE);
    fixture.detectChanges();

    // Verify: all 8 permissions are now held in memory
    expect(app['heldPermissions']()).toEqual([
      'employees:view',
      'employees:create',
      'employees:edit',
      'employees:delete',
      'reports:view',
      'reports:export',
      'users:manage',
      'settings:write',
    ]);

    // Verify: current route STILL remains /unauthorized because route guards only evaluate upon navigation
    expect(router.url).toBe('/unauthorized');
    let compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Permission Available — Ready to Continue');
    expect(compiled.textContent).not.toContain('Access Denied: Authorization Required');

    // 3. User now clicks "Admin Area (Protected)" (navigating to /admin)
    const adminLink = compiled.querySelector('a[routerLink="/admin"]') as HTMLAnchorElement;
    expect(adminLink).toBeTruthy();

    const navigationResult = await router.navigateByUrl('/admin');
    fixture.detectChanges();

    // Verify: navigation successfully opens /admin
    expect(navigationResult).toBe(true);
    expect(router.url).toBe('/admin');
    compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('User Administration & System Configuration');
  });

  // Case 4: Revoking users:manage prevents subsequent navigation to /admin
  it('Case 4: Revoking users:manage prevents subsequent navigation to /admin', async () => {
    // Start with Admin on /admin
    app['selectProfile'](ADMIN_PROFILE);
    fixture.detectChanges();
    await router.navigateByUrl('/admin');
    fixture.detectChanges();
    expect(router.url).toBe('/admin');

    // Revoke 'users:manage' at runtime
    service.revoke('users:manage');
    fixture.detectChanges();
    expect(service.snapshot().has('users:manage')).toBe(false);

    // Navigate to /reports, then try to re-enter /admin
    await router.navigateByUrl('/reports');
    fixture.detectChanges();
    expect(router.url).toBe('/reports');

    const blockedNavigation = await router.navigateByUrl('/admin');
    fixture.detectChanges();

    expect(blockedNavigation).toBe(true); // completed navigation to redirect target
    expect(router.url).toBe('/unauthorized');
  });

  // Case 5: Guest cannot access /admin and redirects to /unauthorized
  it('Case 5: Guest cannot access /admin and redirects to /unauthorized', async () => {
    app['selectProfile'](ANONYMOUS_PROFILE);
    fixture.detectChanges();

    await router.navigateByUrl('/admin');
    fixture.detectChanges();

    expect(router.url).toBe('/unauthorized');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Access Denied: Authorization Required');
  });

  // Case 6: Guest accessing /dashboard or /employees renders restricted directory without leaking employee data
  it('Case 6: Guest accessing /dashboard or /employees renders restricted directory without leaking employee data', async () => {
    app['selectProfile'](ANONYMOUS_PROFILE);
    fixture.detectChanges();

    await router.navigateByUrl('/dashboard');
    fixture.detectChanges();

    expect(router.url).toBe('/dashboard');
    let compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Employee Directory Restricted');
    expect(compiled.querySelector('.employee-table')).toBeNull();

    // Also verify /employees route directly
    await router.navigateByUrl('/employees');
    fixture.detectChanges();
    expect(router.url).toBe('/employees');
    compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Employee Directory Restricted');
    expect(compiled.querySelector('.employee-table')).toBeNull();
  });

  // Case 7: Revoking users:manage while active on /admin keeps screen mounted until navigation is attempted
  it('Case 7: Revoking users:manage while active on /admin keeps screen mounted until navigation is attempted', async () => {
    app['selectProfile'](ADMIN_PROFILE);
    fixture.detectChanges();
    await router.navigateByUrl('/admin');
    fixture.detectChanges();
    expect(router.url).toBe('/admin');
    expect(fixture.nativeElement.textContent).toContain('User Administration & System Configuration');

    // Revoke 'users:manage' at runtime while on /admin
    service.revoke('users:manage');
    fixture.detectChanges();

    // Architectural behavior: Route guards do not automatically re-evaluate mid-lifecycle.
    // Screen remains mounted at /admin until navigation is triggered.
    expect(router.url).toBe('/admin');
    expect(fixture.nativeElement.textContent).toContain('User Administration & System Configuration');

    // As soon as navigation is triggered (re-entering /admin or navigating back):
    await router.navigateByUrl('/reports');
    fixture.detectChanges();
    await router.navigateByUrl('/admin');
    fixture.detectChanges();

    // Guard executes, detects missing users:manage, and redirects to /unauthorized
    expect(router.url).toBe('/unauthorized');
    expect(fixture.nativeElement.textContent).toContain('Access Denied: Authorization Required');
  });

  // Dedicated test suite verifying the reactive UI behavior of UnauthorizedScreen:
  describe('UnauthorizedScreen Reactive UI & Permission State', () => {
    it('1. Staff without users:manage sees the red Access Denied state', async () => {
      app['selectProfile'](STAFF_PROFILE);
      fixture.detectChanges();

      await router.navigateByUrl('/admin');
      fixture.detectChanges();

      expect(router.url).toBe('/unauthorized');
      const compiled = fixture.nativeElement as HTMLElement;

      // Heading must be the denied heading
      const heading = compiled.querySelector('.denied-heading');
      expect(heading).toBeTruthy();
      expect(heading?.textContent).toContain('Access Denied: Authorization Required');

      // Card must not have granted class
      expect(compiled.querySelector('.unauthorized-card')?.classList.contains('granted-card')).toBe(false);

      // Denied explanation must be visible
      expect(compiled.textContent).toContain('requires permissions not held by your active profile');

      // Proceed button and granted heading must be absent
      expect(compiled.querySelector('.proceed-btn')).toBeNull();
      expect(compiled.querySelector('.granted-heading')).toBeNull();
    });

    it('2 & 3 & 4. Switching to Admin immediately displays green Permission Available state, clears stale denied text, and shows Proceed button', async () => {
      // Start at /unauthorized as Staff
      app['selectProfile'](STAFF_PROFILE);
      fixture.detectChanges();
      await router.navigateByUrl('/admin');
      fixture.detectChanges();
      expect(router.url).toBe('/unauthorized');

      // Switch to Admin while on /unauthorized
      app['selectProfile'](ADMIN_PROFILE);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;

      // Card class must reflect granted state
      expect(compiled.querySelector('.unauthorized-card')?.classList.contains('granted-card')).toBe(true);

      // Granted heading must replace denied heading
      const grantedHeading = compiled.querySelector('.granted-heading');
      expect(grantedHeading).toBeTruthy();
      expect(grantedHeading?.textContent).toContain('Permission Available — Ready to Continue');

      // Success message must be displayed
      expect(compiled.textContent).toContain('Your current demo profile has the required users:manage permission');

      // Stale denied heading and explanation must be completely absent
      expect(compiled.querySelector('.denied-heading')).toBeNull();
      expect(compiled.textContent).not.toContain('Access Denied: Authorization Required');
      expect(compiled.textContent).not.toContain('requires permissions not held by your active profile');

      // Proceed button must now be visible
      const proceedBtn = compiled.querySelector('.proceed-btn') as HTMLAnchorElement;
      expect(proceedBtn).toBeTruthy();
      expect(proceedBtn.textContent).toContain('Proceed to Admin Area');
    });

    it('5. Clicking Proceed as Admin successfully opens /admin', async () => {
      // Start at /unauthorized with Admin profile
      app['selectProfile'](ADMIN_PROFILE);
      fixture.detectChanges();
      await router.navigateByUrl('/unauthorized');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const proceedBtn = compiled.querySelector('.proceed-btn') as HTMLAnchorElement;
      expect(proceedBtn).toBeTruthy();

      // Click the Proceed button via DOM dispatchEvent
      proceedBtn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      await fixture.whenStable();
      fixture.detectChanges();

      // Successfully opens /admin
      expect(router.url).toBe('/admin');
      expect(compiled.textContent).toContain('User Administration & System Configuration');
    });

    it('6 & 7. Revoking users:manage redirects protected navigation and returns screen to denied state', async () => {
      // Start at /admin as Admin
      app['selectProfile'](ADMIN_PROFILE);
      fixture.detectChanges();
      await router.navigateByUrl('/admin');
      fixture.detectChanges();
      expect(router.url).toBe('/admin');

      // Revoke 'users:manage' at runtime
      service.revoke('users:manage');
      fixture.detectChanges();

      // Attempt navigation to /admin (via reports)
      await router.navigateByUrl('/reports');
      fixture.detectChanges();
      await router.navigateByUrl('/admin');
      fixture.detectChanges();

      // Guard redirects to /unauthorized
      expect(router.url).toBe('/unauthorized');
      const compiled = fixture.nativeElement as HTMLElement;

      // The screen must return to its denied state
      const heading = compiled.querySelector('.denied-heading');
      expect(heading).toBeTruthy();
      expect(heading?.textContent).toContain('Access Denied: Authorization Required');
      expect(compiled.querySelector('.granted-heading')).toBeNull();
      expect(compiled.querySelector('.proceed-btn')).toBeNull();
      expect(compiled.querySelector('.unauthorized-card')?.classList.contains('granted-card')).toBe(false);
    });

    it('8. Accessible Navigation & Profile Controls: verifies aria labels, landmarks, and aria-expanded', () => {
      const compiled = fixture.nativeElement as HTMLElement;

      // Sidebar landmarks and labels
      const sidebar = compiled.querySelector('aside.app-sidebar');
      expect(sidebar?.getAttribute('aria-label')).toBe('Main Navigation');

      const nav = compiled.querySelector('nav.sidebar-nav');
      expect(nav?.getAttribute('aria-label')).toBe('Sidebar Sections');

      // User profile button aria-expanded state
      const profileBtn = compiled.querySelector('.user-profile-btn') as HTMLButtonElement;
      expect(profileBtn).toBeTruthy();
      expect(profileBtn.getAttribute('aria-expanded')).toBe('false');
      expect(profileBtn.getAttribute('aria-haspopup')).toBe('true');

      // Toggle profile menu
      profileBtn.click();
      fixture.detectChanges();
      expect(profileBtn.getAttribute('aria-expanded')).toBe('true');

      // Verify dropdown role="menu" and role="menuitem"
      const dropdown = compiled.querySelector('.profile-dropdown-card');
      expect(dropdown?.getAttribute('role')).toBe('menu');
      const menuItems = compiled.querySelectorAll('.profile-btn[role="menuitem"]');
      expect(menuItems.length).toBeGreaterThan(0);
    });

    it('9. Critical Runtime Revocation & Re-Grant Scenario (10-Step Verification)', async () => {
      // 1. Start with Admin permissions
      app['selectProfile'](ADMIN_PROFILE);
      fixture.detectChanges();
      expect(service.snapshot().has('users:manage')).toBe(true);

      // 2. Navigate to /admin
      await router.navigateByUrl('/admin');
      fixture.detectChanges();

      // 3. Confirm Admin screen is accessible
      expect(router.url).toBe('/admin');
      let compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.user-table')).toBeTruthy();
      expect(compiled.textContent).toContain('User Administration & System Configuration');

      // 4. Revoke required Admin permission at runtime
      service.revoke('users:manage');
      fixture.detectChanges();
      expect(service.snapshot().has('users:manage')).toBe(false);

      // 5. Observe the current screen: in-screen protected content is reactively retracted
      expect(compiled.querySelector('.user-table')).toBeNull();
      expect(compiled.querySelector('.revocation-alert-box')).toBeTruthy();
      expect(compiled.textContent).toContain('Administrative Access Suspended');

      // 6. Attempt to navigate away and re-enter /admin
      await router.navigateByUrl('/reports');
      fixture.detectChanges();
      expect(router.url).toBe('/reports');

      await router.navigateByUrl('/admin');
      fixture.detectChanges();

      // 7 & 8. Verify route is denied and redirected to /unauthorized
      expect(router.url).toBe('/unauthorized');
      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.denied-heading')).toBeTruthy();
      expect(compiled.textContent).toContain('Access Denied: Authorization Required');

      // 9. Grant the permission again
      service.grant('users:manage');
      fixture.detectChanges();
      expect(service.snapshot().has('users:manage')).toBe(true);

      // Unauthorized screen reactively updates to permission available
      expect(compiled.querySelector('.granted-heading')).toBeTruthy();

      // 10. Verify /admin becomes accessible again
      await router.navigateByUrl('/admin');
      fixture.detectChanges();
      expect(router.url).toBe('/admin');
      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.user-table')).toBeTruthy();
    });

    it('10. Configuration A vs Configuration B distinct application setup behavior', async () => {
      // Apply Configuration A: Workforce Operations (employees:view, employees:create, reports:view)
      service.set(CONFIGURATION_A.permissions);
      fixture.detectChanges();

      // On /employees: "Add New Employee" is permitted (employees:create held)
      await router.navigateByUrl('/employees');
      fixture.detectChanges();
      let compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.add-employee-btn')).toBeTruthy();

      // On /reports: Overview is visible (reports:view held), but CSV export is disabled (reports:export missing)
      await router.navigateByUrl('/reports');
      fixture.detectChanges();
      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.reports-main-card')).toBeTruthy();
      expect(compiled.querySelector('.export-permitted-wrap')).toBeNull();
      expect(compiled.textContent).toContain('CSV Export requires reports:export');

      // Now switch to Configuration B: Analytics & Compliance (employees:view, reports:view, reports:export)
      service.set(CONFIGURATION_B.permissions);
      fixture.detectChanges();

      // On /reports: CSV export is now permitted!
      expect(compiled.querySelector('.export-permitted-wrap')).toBeTruthy();

      // On /employees: "Add New Employee" is now restricted!
      await router.navigateByUrl('/employees');
      fixture.detectChanges();
      compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.add-employee-btn')).toBeNull();
      expect(compiled.textContent).toContain('Creation requires employees:create');
    });

    it('11. Runtime role-based UI visibility and /admin route protection', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [App],
        providers: [provideRouter(routes), provideAccessLens({ roleMap: DEMO_ROLE_MAP })],
      }).compileComponents();

      const roleService = TestBed.inject(AccessLensService);
      const roleRouter = TestBed.inject(Router);
      const roleFixture = TestBed.createComponent(App);
      roleFixture.detectChanges();

      // Assign WorkforceManager role (Config A)
      roleService.setRoles(['WorkforceManager']);
      roleFixture.detectChanges();
      await roleRouter.navigateByUrl('/employees');
      roleFixture.detectChanges();
      expect(roleFixture.nativeElement.querySelector('.add-employee-btn')).toBeTruthy();

      // /admin should be denied (no users:manage)
      await roleRouter.navigateByUrl('/admin');
      roleFixture.detectChanges();
      expect(roleRouter.url).toBe('/unauthorized');

      // Grant Admin role -> /admin becomes accessible
      roleService.grantRole('Admin');
      roleFixture.detectChanges();
      await roleRouter.navigateByUrl('/admin');
      roleFixture.detectChanges();
      expect(roleRouter.url).toBe('/admin');

      // Revoke Admin role while keeping AnalyticsLead -> /admin denied on next navigation
      roleService.grantRole('AnalyticsLead');
      roleService.revokeRole('Admin');
      await roleRouter.navigateByUrl('/reports');
      roleFixture.detectChanges();
      expect(roleFixture.nativeElement.querySelector('.export-permitted-wrap')).toBeTruthy();

      await roleRouter.navigateByUrl('/admin');
      roleFixture.detectChanges();
      expect(roleRouter.url).toBe('/unauthorized');

      // Logout/reset clears all roles and permissions
      roleService.clear();
      roleFixture.detectChanges();
      expect(roleService.rolesSnapshot().size).toBe(0);
      expect(roleService.snapshot().size).toBe(0);
    });
  });
});


