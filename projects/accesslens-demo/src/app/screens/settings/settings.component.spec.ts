import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { SettingsScreen } from './settings.component';
import { AccessLensService, provideAccessLens } from 'accesslens';
import { DEMO_ROLE_MAP } from '../../configs/permission-configs';

describe('SettingsScreen (Dynamic Permission Token Matrix)', () => {
  let fixture: ComponentFixture<SettingsScreen>;
  let component: SettingsScreen;
  let service: AccessLensService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SettingsScreen],
      providers: [AccessLensService],
    }).compileComponents();

    service = TestBed.inject(AccessLensService);
    fixture = TestBed.createComponent(SettingsScreen);
    component = fixture.componentInstance;
  });

  it('creates the permission settings screen', () => {
    expect(component).toBeTruthy();
  });

  it('renders all 8 known permission tokens in the matrix', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    const rows = compiled.querySelectorAll('.token-toggle-row');
    expect(rows.length).toBe(8);
    expect(compiled.textContent).toContain('employees:view');
    expect(compiled.textContent).toContain('users:manage');
  });

  it('grants all permissions when Grant All is triggered', () => {
    service.clear();
    fixture.detectChanges();
    expect(service.snapshot().size).toBe(0);

    component['grantAll']();
    fixture.detectChanges();

    expect(service.snapshot().size).toBe(8);
    expect(service.snapshot().has('users:manage')).toBe(true);
    expect(service.snapshot().has('employees:delete')).toBe(true);
  });

  it('clears all permissions when Clear All is clicked', () => {
    service.grant(['reports:view', 'employees:view']);
    fixture.detectChanges();
    expect(service.snapshot().size).toBe(2);

    service.clear();
    fixture.detectChanges();

    expect(service.snapshot().size).toBe(0);
  });

  it('renders the store JSON snapshot viewer', () => {
    service.grant(['reports:view']);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const jsonPre = compiled.querySelector('.json-viewer');
    expect(jsonPre?.textContent).toContain('reports:view');
    expect(jsonPre?.textContent).toContain('totalHeld');
  });

  it('renders both Application Permission Configurations A and B', () => {
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Configuration A (Workforce Operations)');
    expect(compiled.textContent).toContain('Configuration B (Analytics & Compliance)');
  });

  it('applies Configuration A granting employees:view, employees:create, and reports:view', () => {
    fixture.detectChanges();
    component['applyConfig']('CONFIG_A');
    fixture.detectChanges();

    const snap = service.snapshot();
    expect(snap.size).toBe(3);
    expect(snap.has('employees:view')).toBe(true);
    expect(snap.has('employees:create')).toBe(true);
    expect(snap.has('reports:view')).toBe(true);
    expect(snap.has('reports:export')).toBe(false);
    expect(snap.has('users:manage')).toBe(false);
  });

  it('applies Configuration B granting employees:view, reports:view, and reports:export', () => {
    fixture.detectChanges();
    component['applyConfig']('CONFIG_B');
    fixture.detectChanges();

    const snap = service.snapshot();
    expect(snap.size).toBe(3);
    expect(snap.has('employees:view')).toBe(true);
    expect(snap.has('reports:view')).toBe(true);
    expect(snap.has('reports:export')).toBe(true);
    expect(snap.has('employees:create')).toBe(false);
    expect(snap.has('users:manage')).toBe(false);
  });

  it('resolves Configuration A/B roles, overlapping unions, direct grants, and reset via SettingsScreen', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [SettingsScreen],
      providers: [provideAccessLens({ roleMap: DEMO_ROLE_MAP })],
    });

    const roleService = TestBed.inject(AccessLensService);
    const roleFixture = TestBed.createComponent(SettingsScreen);
    const roleComponent = roleFixture.componentInstance;
    roleFixture.detectChanges();

    // Assign Configuration A role
    roleComponent['assignRole']('WorkforceManager');
    roleFixture.detectChanges();
    expect(roleService.snapshot().has('employees:create')).toBe(true);
    expect(roleService.snapshot().has('reports:export')).toBe(false);

    // Grant direct permission + overlapping AnalyticsLead role
    roleService.grant('settings:write');
    roleComponent['toggleRole']('AnalyticsLead');
    roleFixture.detectChanges();
    expect(roleService.snapshot().has('reports:export')).toBe(true);
    expect(roleService.snapshot().has('settings:write')).toBe(true);

    // Revoke WorkforceManager: overlapping employees:view & reports:view remain via AnalyticsLead
    roleComponent['toggleRole']('WorkforceManager');
    roleFixture.detectChanges();
    expect(roleService.snapshot().has('employees:create')).toBe(false);
    expect(roleService.snapshot().has('employees:view')).toBe(true);
    expect(roleService.snapshot().has('reports:view')).toBe(true);
    expect(roleService.snapshot().has('settings:write')).toBe(true);

    // Clear all (logout/reset)
    roleService.clear();
    roleFixture.detectChanges();
    expect(roleService.rolesSnapshot().size).toBe(0);
    expect(roleService.snapshot().size).toBe(0);
  });
});

