import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AccessLensService } from 'accesslens';
import { ReportsScreen } from './reports.component';

describe('ReportsScreen (Positive & Negative Access Control)', () => {
  let fixture: ComponentFixture<ReportsScreen>;
  let service: AccessLensService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReportsScreen],
    }).compileComponents();

    fixture = TestBed.createComponent(ReportsScreen);
    service = TestBed.inject(AccessLensService);
  });

  it('denies access and renders Access Denied fallback when reports:view is missing', () => {
    service.clear();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.reports-main-card')).toBeNull();
    expect(el.querySelector('.card-warning')?.textContent).toContain('Access Denied');
  });

  it('renders report overview when reports:view is granted while keeping export and analytics restricted', () => {
    service.set(['reports:view']);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.reports-main-card')).toBeTruthy();
    expect(el.querySelector('.export-permitted-wrap')).toBeNull();
    expect(el.querySelector('.disabled-action-banner')?.textContent).toContain('reports:export');
    expect(el.querySelector('.analytics-content.restricted')?.textContent).toContain(
      'Detailed revenue analytics are hidden'
    );
    expect(el.textContent).toContain('Denied: Missing at least one required permission.');
    expect(el.textContent).toContain('Denied: You hold neither permission.');
  });

  it('unlocks CSV export, executive analytics, and ALL/ANY policy pills when reports:export is granted', () => {
    service.set(['reports:view', 'reports:export']);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.export-permitted-wrap')).toBeTruthy();
    expect(el.querySelector('.disabled-action-banner')).toBeNull();
    expect(el.querySelector('.analytics-content.granted')?.textContent).toContain(
      'Confidential Data Unlocked'
    );
    expect(el.textContent).toContain('ALL conditions met: You have both permissions.');
    expect(el.textContent).toContain('ANY condition met: You hold at least one permission.');
  });

  it('satisfies ANY check with settings:write alone while keeping ALL check denied', () => {
    service.set(['reports:view', 'settings:write']);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Denied: Missing at least one required permission.');
    expect(el.textContent).toContain('ANY condition met: You hold at least one permission.');
  });

  it('reactively hides analytics and report content when permissions are revoked at runtime', () => {
    service.set(['reports:view', 'reports:export']);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.analytics-content.granted')).toBeTruthy();

    service.revoke('reports:export');
    fixture.detectChanges();
    expect(el.querySelector('.analytics-content.granted')).toBeNull();
    expect(el.querySelector('.analytics-content.restricted')).toBeTruthy();

    service.revoke('reports:view');
    fixture.detectChanges();
    expect(el.querySelector('.reports-main-card')).toBeNull();
    expect(el.querySelector('.card-warning')?.textContent).toContain('Access Denied');
  });
});
