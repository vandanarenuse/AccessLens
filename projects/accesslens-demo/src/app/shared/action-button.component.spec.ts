import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';
import { ActionButtonComponent } from './action-button.component';

describe('ActionButtonComponent (Standardized Circular Action Buttons)', () => {
  let fixture: ComponentFixture<ActionButtonComponent>;
  let component: ActionButtonComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActionButtonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ActionButtonComponent);
    component = fixture.componentInstance;
  });

  it('renders a view button with eye icon and default label', () => {
    component.actionType = 'view';
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button).toBeTruthy();
    expect(button.classList.contains('action-btn-view')).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('View Details');
    expect(button.getAttribute('title')).toBe('View Details');
    expect(button.querySelector('svg')).toBeTruthy();
  });

  it('renders an edit button with pencil icon and custom label', () => {
    component.actionType = 'edit';
    component.label = 'Edit Profile';
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.classList.contains('action-btn-edit')).toBe(true);
    expect(button.classList.contains('edit-btn')).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Edit Profile');
    expect(button.getAttribute('title')).toBe('Edit Profile');
  });

  it('renders a delete button with trash icon and danger style class', () => {
    component.actionType = 'delete';
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.classList.contains('action-btn-delete')).toBe(true);
    expect(button.classList.contains('delete-btn')).toBe(true);
  });

  it('renders download button with download outline icon', () => {
    component.actionType = 'download';
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.classList.contains('action-btn-download')).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Download');
  });

  it('renders settings button with settings outline icon', () => {
    component.actionType = 'settings';
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(button.classList.contains('action-btn-settings')).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Settings');
  });

  it('emits clicked event when not disabled', () => {
    component.actionType = 'view';
    let clickedCount = 0;
    component.clicked.subscribe(() => clickedCount++);

    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();

    expect(clickedCount).toBe(1);
  });

  it('does not emit clicked event when disabled', () => {
    component.actionType = 'delete';
    component.disabled = true;
    let clickedCount = 0;
    component.clicked.subscribe(() => clickedCount++);

    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    button.click();

    expect(clickedCount).toBe(0);
    expect(button.disabled).toBe(true);
  });
});
