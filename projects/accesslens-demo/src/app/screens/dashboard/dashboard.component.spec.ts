import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, beforeEach } from 'vitest';
import { DashboardScreen } from './dashboard.component';
import { AccessLensService } from 'accesslens';

describe('DashboardScreen (Admina AccessLens Reference Dashboard)', () => {
  let fixture: ComponentFixture<DashboardScreen>;
  let component: DashboardScreen;
  let service: AccessLensService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardScreen],
      providers: [provideRouter([]), AccessLensService],
    }).compileComponents();

    service = TestBed.inject(AccessLensService);
    fixture = TestBed.createComponent(DashboardScreen);
    component = fixture.componentInstance;
  });

  describe('When user has employee viewing permissions (Admin or Staff)', () => {
    beforeEach(() => {
      service.grant(['employees:view']);
      fixture.detectChanges();
    });

    it('should create the dashboard screen', () => {
      expect(component).toBeTruthy();
    });

    it('should render all 4 compact metric cards matching reference screenshot', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Total Users');
      expect(compiled.textContent).toContain('124,563');
      expect(compiled.textContent).toContain('Access Requests');
      expect(compiled.textContent).toContain('18,425');
      expect(compiled.textContent).toContain('Permission Coverage');
      expect(compiled.textContent).toContain('35.5%');
      expect(compiled.textContent).toContain('Active Grants');
    });

    it('should render the Evaluation Status card with 4-segment progress bar', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Evaluation Status');
      expect(compiled.textContent).toContain('Live evaluation performance');
      expect(compiled.querySelectorAll('.stacked-labels span').length).toBe(4);
      expect(compiled.querySelectorAll('.status-item').length).toBe(4);
    });

    it('should render the Security Health card with 85% and smooth area wave SVG', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Security Health');
      expect(compiled.querySelector('.health-percentage')?.textContent).toBe('85%');
      expect(compiled.querySelector('.area-wave-svg')).toBeTruthy();
    });

    it('should render the Permission Activity Overview chart with stat boxes', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Permission Activity Overview');
      expect(compiled.textContent).toContain('5,458');
      expect(compiled.textContent).toContain('1,254');
      expect(compiled.querySelector('.lines-svg')).toBeTruthy();
    });

    it('should render the Access Decisions and Role Distribution doughnut cards', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('Access Decisions');
      expect(compiled.textContent).toContain('Role Distribution');
      expect(compiled.querySelectorAll('.doughnut-svg').length).toBe(2);
    });

    it('should render the quick employee portal banner for authorized users', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.quick-directory-banner')).toBeTruthy();
      expect(compiled.textContent).toContain('Employee Management');
    });
  });

  describe('When user has zero permissions (Guest / Cleared Profile)', () => {
    beforeEach(() => {
      service.clear();
      fixture.detectChanges();
    });

    it('should render the restricted directory warning card', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.card-restricted')).toBeTruthy();
      expect(compiled.textContent).toContain('Employee Directory Restricted');
      expect(compiled.textContent).toContain('employees:view');
    });
  });
});

