import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccessLensService } from 'accesslens';
import { NotificationCenterComponent } from './notification-center.component';
import { NotificationService } from './notification.service';
import { AdminScreen } from '../screens/admin/admin.component';
import { EmployeesScreen } from '../screens/employees/employees.component';
import { ReportsScreen } from '../screens/reports/reports.component';
import { SettingsScreen } from '../screens/settings/settings.component';

describe('NotificationCenterComponent & Non-Blocking Notifications (CS-03)', () => {
  let service: NotificationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        NotificationCenterComponent,
        AdminScreen,
        EmployeesScreen,
        ReportsScreen,
        SettingsScreen,
      ],
    });
    service = TestBed.inject(NotificationService);
    service.clear();
  });

  it('renders success, error, warning, and info types with accessible labels and ARIA live roles', () => {
    const fixture = TestBed.createComponent(NotificationCenterComponent);
    service.success('Saved successfully', 0);
    service.error('Critical failure', 0);
    service.warning('Permission revoked', 0);
    service.info('Viewing details', 0);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const cards = Array.from(el.querySelectorAll('.toast-card'));
    expect(cards.length).toBe(4);

    expect(cards[0].getAttribute('role')).toBe('status');
    expect(cards[0].getAttribute('aria-live')).toBe('polite');
    expect(cards[0].textContent).toContain('Success');
    expect(cards[0].textContent).toContain('Saved successfully');

    expect(cards[1].getAttribute('role')).toBe('alert');
    expect(cards[1].getAttribute('aria-live')).toBe('assertive');
    expect(cards[1].textContent).toContain('Error');
    expect(cards[1].textContent).toContain('Critical failure');

    expect(cards[2].getAttribute('role')).toBe('status');
    expect(cards[2].textContent).toContain('Warning');

    expect(cards[3].getAttribute('role')).toBe('status');
    expect(cards[3].textContent).toContain('Info');
  });

  it('dismisses a notification when the dismiss button is clicked', () => {
    const fixture = TestBed.createComponent(NotificationCenterComponent);
    service.info('First message', 0);
    service.success('Second message', 0);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.toast-card').length).toBe(2);

    const dismissBtn = el.querySelector('.toast-dismiss') as HTMLButtonElement;
    expect(dismissBtn.getAttribute('aria-label')).toBe('Dismiss Info notification');
    dismissBtn.click();
    fixture.detectChanges();

    const remaining = el.querySelectorAll('.toast-card');
    expect(remaining.length).toBe(1);
    expect(remaining[0].textContent).toContain('Second message');
  });

  it('handles repeated identical notifications predictably and caps stack size at 4', () => {
    const fixture = TestBed.createComponent(NotificationCenterComponent);
    const id1 = service.info('Repeated notice', 0);
    const id2 = service.info('Repeated notice', 0);
    expect(id2).toBeGreaterThan(id1);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.toast-card').length).toBe(2);

    service.info('Third', 0);
    service.info('Fourth', 0);
    service.info('Fifth', 0);
    fixture.detectChanges();

    const cards = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('.toast-card')
    );
    expect(cards.length).toBe(4);
    expect(cards[3].textContent).toContain('Fifth');
  });

  it('emits non-blocking notifications from Admin, Employees, Reports, and Settings without calling window.alert', () => {
    const alertSpy = vi.spyOn(globalThis, 'alert').mockImplementation(() => undefined);
    const accessLens = TestBed.inject(AccessLensService);
    accessLens.set(['users:manage', 'employees:view', 'employees:edit', 'reports:view', 'reports:export']);

    const admin = TestBed.createComponent(AdminScreen).componentInstance;
    admin['onViewMember']('Alex Rivera');
    admin['onEditMember']('Alex Rivera');
    admin['revokeUserManage']();
    expect(accessLens.has('users:manage')()).toBe(false);

    const employees = TestBed.createComponent(EmployeesScreen).componentInstance;
    employees['onEditEmployee'](employees['employees']()[0]);

    const reports = TestBed.createComponent(ReportsScreen).componentInstance;
    reports['onViewInsights']();
    reports['onExportClick']();

    const settings = TestBed.createComponent(SettingsScreen).componentInstance;
    settings['onResync']();

    expect(alertSpy).not.toHaveBeenCalled();
    expect(service.notifications().length).toBe(4);
    expect(service.notifications().some((n) => n.message.includes('Engine state re-synchronized'))).toBe(true);

    alertSpy.mockRestore();
  });
});
