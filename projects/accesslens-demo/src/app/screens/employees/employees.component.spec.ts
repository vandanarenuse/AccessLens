import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { EmployeesScreen, EmployeeRecord } from './employees.component';
import { AccessLensService, provideAccessLens } from 'accesslens';
import { CONFIGURATION_A, CONFIGURATION_B, DEMO_ROLE_MAP } from '../../configs/permission-configs';

describe('EmployeesScreen (Enterprise Employee Management Dashboard)', () => {
  let fixture: ComponentFixture<EmployeesScreen>;
  let component: EmployeesScreen;
  let service: AccessLensService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmployeesScreen],
      providers: [AccessLensService],
    }).compileComponents();

    service = TestBed.inject(AccessLensService);
    fixture = TestBed.createComponent(EmployeesScreen);
    component = fixture.componentInstance;
  });

  describe('Permission: employees:view granted (Staff / Standard Access)', () => {
    beforeEach(() => {
      service.grant(['employees:view']);
      fixture.detectChanges();
    });

    it('renders the employee dashboard header and metric cards', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.header-titles h2')?.textContent).toContain(
        'Enterprise Employee Management'
      );
      const metricValues = compiled.querySelectorAll('.metric-value');
      expect(metricValues.length).toBe(4);
      expect(metricValues[0].textContent).toBe('5'); // 5 initial records
    });

    it('renders the employee table with all initial employees', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const rows = compiled.querySelectorAll('.employee-table tbody tr');
      expect(rows.length).toBe(5);
      expect(compiled.textContent).toContain('Alex Rivera');
      expect(compiled.textContent).toContain('Sam Chen');
    });

    it('does NOT render the Add New Employee button without employees:create', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.add-employee-btn')).toBeNull();
      expect(compiled.querySelector('.action-restricted-hint')?.textContent).toContain(
        'Creation requires employees:create'
      );
    });

    it('renders the circular View action button for each employee row', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const viewButtons = compiled.querySelectorAll('.action-btn-view');
      expect(viewButtons.length).toBe(5);
    });

    it('does NOT render Edit or Delete action buttons for Staff without permissions', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.action-btn-edit')).toBeNull();
      expect(compiled.querySelector('.action-btn-delete')).toBeNull();
      expect(compiled.querySelector('.edit-btn')).toBeNull();
      expect(compiled.querySelector('.delete-btn')).toBeNull();
    });

    it('opens employee details modal when View circular button is clicked, and closes on close button', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const viewBtn = compiled.querySelector<HTMLButtonElement>('.action-btn-view');
      expect(viewBtn).toBeTruthy();

      viewBtn?.click();
      fixture.detectChanges();

      // Modal dialog is displayed
      const modal = compiled.querySelector('.modal-card');
      expect(modal).toBeTruthy();
      expect(modal?.textContent).toContain('Alex Rivera');
      expect(modal?.textContent).toContain('alex.rivera@enterprise.corp');
      expect(modal?.textContent).toContain('Engineering & Technology');

      // Close modal
      const closeBtn = compiled.querySelector<HTMLButtonElement>('.modal-close-btn');
      closeBtn?.click();
      fixture.detectChanges();

      expect(compiled.querySelector('.modal-card')).toBeNull();
    });

    it('filters employee directory based on search query', () => {
      component['searchQuery'].set('Engineering');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const rows = compiled.querySelectorAll('.employee-table tbody tr');
      expect(rows.length).toBe(1); // Alex Rivera

      expect(compiled.textContent).toContain('Alex Rivera');
      expect(compiled.textContent).not.toContain('Sam Chen');
    });

    it('displays empty state when search query matches no employees', () => {
      component['searchQuery'].set('NonExistentEmployee123');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.empty-state')).toBeTruthy();
      expect(compiled.textContent).toContain('No Employees Found');
      expect(compiled.textContent).toContain('NonExistentEmployee123');
    });

    it('renders Staff Viewer tier badge using strategy: any', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.metric-value-staff')?.textContent).toContain('Staff Viewer');
      expect(compiled.textContent).toContain('Strategy: ANY matched');
    });
  });

  describe('Permission: Full Admin (employees:view, employees:create, employees:edit, employees:delete, users:manage)', () => {
    beforeEach(() => {
      service.grant([
        'employees:view',
        'employees:create',
        'employees:edit',
        'employees:delete',
        'users:manage',
      ]);
      fixture.detectChanges();
    });

    it('renders the Add New Employee action button', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const addBtn = compiled.querySelector('.add-employee-btn');
      expect(addBtn).toBeTruthy();
      expect(addBtn?.textContent).toContain('Add New Employee');
    });

    it('adds a new employee when onAddEmployee is executed', () => {
      component['onAddEmployee']();
      fixture.detectChanges();

      expect(component['employees']().length).toBe(6);
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).toContain('New Candidate');
    });

    it('renders View, Edit, and Delete circular action buttons for Admin', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const viewButtons = compiled.querySelectorAll('.action-btn-view');
      const editButtons = compiled.querySelectorAll('.action-btn-edit');
      const deleteButtons = compiled.querySelectorAll('.action-btn-delete');

      expect(viewButtons.length).toBe(5);
      expect(editButtons.length).toBe(5);
      expect(deleteButtons.length).toBe(5);
    });

    it('deletes an employee when onDeleteEmployee is called', () => {
      const targetEmp: EmployeeRecord = component['employees']()[0];
      component['onDeleteEmployee'](targetEmp);
      fixture.detectChanges();

      expect(component['employees']().length).toBe(4);
      expect(component['employees']().some((e: EmployeeRecord) => e.id === targetEmp.id)).toBe(false);

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.textContent).not.toContain(targetEmp.name);
    });

    it('renders Full Admin badge on Tier metric card via strategy: all', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.metric-value-granted')?.textContent).toContain('Full Admin');
      expect(compiled.textContent).toContain('Strategy: ALL verified');
    });
  });

  describe('Unauthenticated / Anonymous Access (No permissions held)', () => {
    beforeEach(() => {
      service.clear();
      fixture.detectChanges();
    });

    it('does NOT render the employee table or search toolbar', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.employee-table')).toBeNull();
      expect(compiled.querySelector('.directory-toolbar')).toBeNull();
    });

    it('renders the restricted access fallback card with security warning', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const restrictedCard = compiled.querySelector('.card-restricted');
      expect(restrictedCard).toBeTruthy();
      expect(restrictedCard?.textContent).toContain('Employee Directory Restricted');
      expect(restrictedCard?.textContent).toContain('employees:view');
    });

    it('renders Restricted tier badge when neither all nor any strategy matches', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('.metric-value-denied')?.textContent).toContain('Restricted');
      expect(compiled.textContent).toContain('Zero permissions held');
    });
  });

  describe('Field-level display masking (accesslens/masking)', () => {
    it('renders hidden cells with zero raw data leakage when unauthenticated', () => {
      service.clear();
      fixture.detectChanges();

      const table = fixture.nativeElement.querySelector('.masking-table') as HTMLElement;
      expect(table).toBeTruthy();
      expect(table.querySelector('.mask-email')?.textContent).toBe('');
      expect(table.querySelector('.mask-phone')?.textContent).toBe('');
      expect(table.querySelector('.mask-salary')?.textContent).toBe('');
      expect(table.outerHTML).not.toContain('alex.rivera@enterprise.corp');
      expect(table.outerHTML).not.toContain('+1-555-010-4101');
      expect(table.outerHTML).not.toContain('$145,000');
    });

    it('updates email, phone, and salary masking across Configuration A, Configuration B, any/all direct grants, and revocations', () => {
      // Configuration A: employees:view, employees:create, reports:view
      service.set(CONFIGURATION_A.permissions);
      fixture.detectChanges();

      const firstRow = fixture.nativeElement.querySelector('.masking-row') as HTMLElement;
      expect(firstRow.querySelector('.mask-email')?.textContent).toBe('a••••••••••@enterprise.corp');
      expect(firstRow.querySelector('.mask-phone')?.textContent).toBe('•••••••••••4101');
      expect(firstRow.querySelector('.mask-salary')?.textContent).toBe('••••••••');

      // Configuration B: employees:view, reports:view, reports:export (no employees:create -> salary hidden)
      service.set(CONFIGURATION_B.permissions);
      fixture.detectChanges();
      expect(firstRow.querySelector('.mask-email')?.textContent).toBe('a••••••••••@enterprise.corp');
      expect(firstRow.querySelector('.mask-phone')?.textContent).toBe('•••••••••••4101');
      expect(firstRow.querySelector('.mask-salary')?.textContent).toBe('');

      // Grant employees:edit -> email becomes full via 'any' strategy while phone stays masked
      service.grant('employees:edit');
      fixture.detectChanges();
      expect(firstRow.querySelector('.mask-email')?.textContent).toBe('alex.rivera@enterprise.corp');
      expect(firstRow.querySelector('.mask-phone')?.textContent).toBe('•••••••••••4101');

      // Grant users:manage without settings:write -> phone full, salary still hidden ('all' requires settings:write)
      service.grant('users:manage');
      fixture.detectChanges();
      expect(firstRow.querySelector('.mask-phone')?.textContent).toBe('+1-555-010-4101');
      expect(firstRow.querySelector('.mask-salary')?.textContent).toBe('');

      // Grant settings:write -> salary full ('all' satisfied)
      service.grant('settings:write');
      fixture.detectChanges();
      expect(firstRow.querySelector('.mask-salary')?.textContent).toBe('$145,000');

      // Revoke settings:write -> salary immediately reverts to hidden
      service.revoke('settings:write');
      fixture.detectChanges();
      expect(firstRow.querySelector('.mask-salary')?.textContent).toBe('');
    });

    it('updates masked and full display reactively using role-derived permissions', () => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [EmployeesScreen],
        providers: [provideAccessLens({ roleMap: DEMO_ROLE_MAP })],
      });

      const roleService = TestBed.inject(AccessLensService);
      const roleFixture = TestBed.createComponent(EmployeesScreen);
      const firstRow = () => roleFixture.nativeElement.querySelector('.masking-row') as HTMLElement;

      roleService.setRoles(['Staff']);
      roleFixture.detectChanges();
      expect(firstRow().querySelector('.mask-email')?.textContent).toBe('a••••••••••@enterprise.corp');
      expect(firstRow().querySelector('.mask-salary')?.textContent).toBe('');

      roleService.setRoles(['WorkforceManager']);
      roleFixture.detectChanges();
      expect(firstRow().querySelector('.mask-salary')?.textContent).toBe('••••••••');

      roleService.setRoles(['Admin']);
      roleFixture.detectChanges();
      expect(firstRow().querySelector('.mask-email')?.textContent).toBe('alex.rivera@enterprise.corp');
      expect(firstRow().querySelector('.mask-phone')?.textContent).toBe('+1-555-010-4101');
      expect(firstRow().querySelector('.mask-salary')?.textContent).toBe('$145,000');

      roleService.clear();
      roleFixture.detectChanges();
      expect(firstRow().querySelector('.mask-email')?.textContent).toBe('');
      expect(firstRow().querySelector('.mask-phone')?.textContent).toBe('');
      expect(firstRow().querySelector('.mask-salary')?.textContent).toBe('');
    });
  });
});
