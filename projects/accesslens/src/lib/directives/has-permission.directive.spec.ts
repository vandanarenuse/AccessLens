import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { HasPermissionDirective } from './has-permission.directive';
import { PermissionStore } from '../store/permission-store';
import { provideAccessLens } from '../config/accesslens-config';

@Component({
  template: `
    <div id="single-target" *hasPermission="singlePerm()">
      <span class="protected-content">Single Content</span>
    </div>

    <div id="multi-all-target" *hasPermission="multiPerms(); strategy: 'all'">
      <span class="protected-content">All Content</span>
    </div>

    <div id="multi-any-target" *hasPermission="multiPerms(); strategy: 'any'">
      <span class="protected-content">Any Content</span>
    </div>

    <div id="else-target" *hasPermission="elseCheckPerm(); else fallbackTpl">
      <span class="protected-content">Protected Content</span>
    </div>
    <ng-template #fallbackTpl>
      <span id="fallback-content">Fallback Content</span>
    </ng-template>
  `,
  imports: [HasPermissionDirective],
  standalone: true,
})
class DirectiveTestHost {
  readonly singlePerm = signal<string | readonly string[] | null | undefined>('reports:view');
  readonly multiPerms = signal<readonly string[]>(['reports:view', 'reports:export']);
  readonly elseCheckPerm = signal<string | readonly string[] | null | undefined>('admin:access');
}

describe('HasPermissionDirective (*hasPermission)', () => {
  let fixture: ComponentFixture<DirectiveTestHost>;
  let host: DirectiveTestHost;
  let store: PermissionStore;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DirectiveTestHost],
      providers: [PermissionStore],
    }).compileComponents();

    store = TestBed.inject(PermissionStore);
    store.clear();

    fixture = TestBed.createComponent(DirectiveTestHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('Single permission visibility', () => {
    it('should not render protected content when permission is not held', () => {
      fixture.detectChanges();
      const element = fixture.nativeElement.querySelector('#single-target');
      expect(element).toBeNull();
    });

    it('should render protected content when permission is granted at runtime', () => {
      store.grant('reports:view');
      fixture.detectChanges();

      const element = fixture.nativeElement.querySelector('#single-target');
      expect(element).not.toBeNull();
      expect(element?.textContent?.trim()).toBe('Single Content');
    });

    it('should destroy protected content when permission is revoked at runtime', () => {
      store.grant('reports:view');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#single-target')).not.toBeNull();

      store.revoke('reports:view');
      fixture.detectChanges();

      const element = fixture.nativeElement.querySelector('#single-target');
      expect(element).toBeNull();
    });
  });

  describe("Strategy 'all' vs 'any'", () => {
    it("should require all permissions under 'all' strategy", () => {
      store.grant('reports:view');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('#multi-all-target')).toBeNull();

      store.grant('reports:export');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('#multi-all-target')).not.toBeNull();
    });

    it("should grant access with at least one permission under 'any' strategy", () => {
      expect(fixture.nativeElement.querySelector('#multi-any-target')).toBeNull();

      store.grant('reports:view');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('#multi-any-target')).not.toBeNull();
    });
  });

  describe('Fallback template (else)', () => {
    it('should display the fallback template when access is denied', () => {
      fixture.detectChanges();

      const protectedContent = fixture.nativeElement.querySelector('#else-target');
      const fallbackContent = fixture.nativeElement.querySelector('#fallback-content');

      expect(protectedContent).toBeNull();
      expect(fallbackContent).not.toBeNull();
      expect(fallbackContent?.textContent?.trim()).toBe('Fallback Content');
    });

    it('should switch from fallback to protected view when permission is granted', () => {
      store.grant('admin:access');
      fixture.detectChanges();

      const protectedContent = fixture.nativeElement.querySelector('#else-target');
      const fallbackContent = fixture.nativeElement.querySelector('#fallback-content');

      expect(protectedContent).not.toBeNull();
      expect(fallbackContent).toBeNull();
    });

    it('should switch back to fallback template when permission is revoked', () => {
      store.grant('admin:access');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#else-target')).not.toBeNull();

      store.revoke('admin:access');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('#else-target')).toBeNull();
      expect(fixture.nativeElement.querySelector('#fallback-content')).not.toBeNull();
    });
  });

  describe('Edge cases and cleanup', () => {
    it('should deny access when permissions input is set to null or empty', () => {
      store.grant('reports:view');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#single-target')).not.toBeNull();

      host.singlePerm.set(null);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#single-target')).toBeNull();

      host.singlePerm.set([]);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#single-target')).toBeNull();
    });

    it('should fail closed and render fallback when token is whitespace-only', () => {
      // Seed permissions in the store to ensure failure is due to token validation
      store.grant(['reports:view', 'admin:access']);
      fixture.detectChanges();

      // Configure elseCheckPerm with whitespace-only string
      host.elseCheckPerm.set('   ');
      fixture.detectChanges();

      // Protected content must not be rendered
      expect(fixture.nativeElement.querySelector('#else-target')).toBeNull();
      // Configured fallback must be rendered
      const fallbackContent = fixture.nativeElement.querySelector('#fallback-content');
      expect(fallbackContent).not.toBeNull();
      expect(fallbackContent?.textContent?.trim()).toBe('Fallback Content');
    });

    it('should not duplicate views when state is updated without permission change', () => {
      store.grant('reports:view');
      fixture.detectChanges();

      // Additional change detection cycles
      fixture.detectChanges();
      fixture.detectChanges();

      const elements = fixture.nativeElement.querySelectorAll('#single-target');
      expect(elements.length).toBe(1);
    });

    it('should clean up views on component destruction', () => {
      store.grant('reports:view');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('#single-target')).not.toBeNull();

      fixture.destroy();
      // No errors or memory leaks during destruction
    });
  });

  describe('Reactive role-based visibility updates', () => {
    it('updates directive visibility reactively when roles are granted, revoked, or cleared', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [DirectiveTestHost],
        providers: [
          provideAccessLens({
            roleMap: {
              Admin: ['admin:access', 'reports:view', 'reports:export'],
              Viewer: ['reports:view'],
            },
          }),
        ],
      });

      const roleFixture = TestBed.createComponent(DirectiveTestHost);
      const roleStore = TestBed.inject(PermissionStore);

      roleStore.setRoles(['Viewer']);
      roleFixture.detectChanges();
      expect(roleFixture.nativeElement.querySelector('#single-target')).not.toBeNull();
      expect(roleFixture.nativeElement.querySelector('#else-target')).toBeNull();
      expect(roleFixture.nativeElement.querySelector('#fallback-content')).not.toBeNull();

      roleStore.grantRole('Admin');
      roleFixture.detectChanges();
      expect(roleFixture.nativeElement.querySelector('#single-target')).not.toBeNull();
      expect(roleFixture.nativeElement.querySelector('#else-target')).not.toBeNull();
      expect(roleFixture.nativeElement.querySelector('#fallback-content')).toBeNull();

      roleStore.revokeRole('Admin');
      roleFixture.detectChanges();
      expect(roleFixture.nativeElement.querySelector('#single-target')).not.toBeNull();
      expect(roleFixture.nativeElement.querySelector('#else-target')).toBeNull();
      expect(roleFixture.nativeElement.querySelector('#fallback-content')).not.toBeNull();

      roleStore.clear();
      roleFixture.detectChanges();
      expect(roleFixture.nativeElement.querySelector('#single-target')).toBeNull();
      expect(roleFixture.nativeElement.querySelector('#else-target')).toBeNull();
    });
  });
});
