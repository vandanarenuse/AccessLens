import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { AdminScreen } from './admin.component';
import { AccessLensService } from 'accesslens';

describe('AdminScreen (Protected Admin Area & Reactive Protection)', () => {
  let fixture: ComponentFixture<AdminScreen>;
  let component: AdminScreen;
  let service: AccessLensService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminScreen],
      providers: [AccessLensService],
    }).compileComponents();

    service = TestBed.inject(AccessLensService);
    fixture = TestBed.createComponent(AdminScreen);
    component = fixture.componentInstance;
  });

  describe('When users:manage is granted', () => {
    beforeEach(() => {
      service.grant(['users:manage', 'settings:write']);
      fixture.detectChanges();
    });

    it('renders the admin screen title and security banner', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('h2')?.textContent).toContain(
        'User Administration & System Configuration'
      );
      expect(compiled.querySelector('.badge-admin')?.textContent).toContain('Protected Route');
      expect(compiled.querySelector('.security-banner')).toBeTruthy();
    });

    it('renders the organization members table with edit buttons', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const rows = compiled.querySelectorAll('.user-table tbody tr');
      expect(rows.length).toBe(3);
      expect(compiled.textContent).toContain('Alex Rivera');
      expect(compiled.textContent).toContain('Sam Chen');
      expect(compiled.textContent).toContain('Taylor Jordan');
    });

    it('renders Edit Settings button when settings:write is held', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Edit Settings');
    });

    it('displays fallback when settings:write is missing', () => {
      service.revoke('settings:write');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('No write permission');
    });
  });

  describe('Reactive in-screen protection: when users:manage is revoked mid-session', () => {
    beforeEach(() => {
      service.grant(['users:manage']);
      fixture.detectChanges();
    });

    it('reactively retracts the user table and renders the revocation alert box', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.user-table')).toBeTruthy();

      // Revoke permission while screen is mounted
      service.revoke('users:manage');
      fixture.detectChanges();

      // Member data is reactively removed from the view
      expect(compiled.querySelector('.user-table')).toBeNull();

      // Clear revocation alert is rendered
      const alertBox = compiled.querySelector('.revocation-alert-box');
      expect(alertBox).toBeTruthy();
      expect(alertBox?.textContent).toContain('Administrative Access Suspended');
      expect(alertBox?.textContent).toContain('users:manage');
    });
  });
});

