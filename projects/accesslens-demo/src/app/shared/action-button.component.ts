import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

export type ActionButtonType = 'view' | 'edit' | 'delete' | 'download' | 'settings';

/**
 * Standardized circular icon-only action button component matching the
 * AccessLens Admina design system.
 *
 * Types:
 * - 'view': light-blue circular background (#E8F1FF) with blue eye outline icon (#4F83FF)
 * - 'edit': light-green circular background (#E3F9EA) with green pencil outline icon (#16A34A)
 * - 'delete': light-red circular background (#FFE5E7) with red trash outline icon (#EF4444)
 * - 'download': light-purple circular background (#F3E8FF) with purple download outline icon (#9333EA)
 * - 'settings': light-blue circular background (#EFF6FF) with blue gear outline icon (#2563EB)
 */
@Component({
  selector: 'app-action-button',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      type="button"
      [class]="buttonClasses"
      [disabled]="disabled"
      [attr.aria-label]="computedAriaLabel"
      [attr.title]="label || defaultTitle"
      (click)="handleClick($event)"
    >
      @switch (actionType) {
        @case ('view') {
          <!-- View Eye Outline Icon (17px) -->
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
            <circle cx="12" cy="12" r="3"></circle>
          </svg>
        }
        @case ('edit') {
          <!-- Edit Pencil Outline Icon (17px) -->
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
          </svg>
        }
        @case ('delete') {
          <!-- Delete Trash Outline Icon (17px) -->
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
        }
        @case ('download') {
          <!-- Download Outline Icon (17px) -->
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
        }
        @case ('settings') {
          <!-- Settings Gear Outline Icon (17px) -->
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
        }
      }
      <span class="sr-only">{{ computedAriaLabel }}</span>
    </button>
  `,
  styles: [`
    :host {
      display: inline-flex;
    }
  `],
})
export class ActionButtonComponent {
  @Input({ required: true }) public actionType: ActionButtonType = 'view';
  @Input() public label?: string;
  @Input() public disabled = false;
  @Output() public readonly clicked = new EventEmitter<MouseEvent>();

  protected get buttonClasses(): string {
    const classes = [
      'action-btn',
      'action-icon-btn',
      `action-btn-${this.actionType}`,
      `action-icon-btn--${this.actionType}`,
    ];
    if (this.actionType === 'edit') classes.push('edit-btn');
    if (this.actionType === 'delete') classes.push('delete-btn');
    if (this.actionType === 'view') classes.push('view-btn');
    return classes.join(' ');
  }

  protected get defaultTitle(): string {
    switch (this.actionType) {
      case 'view': return 'View Details';
      case 'edit': return 'Edit';
      case 'delete': return 'Delete';
      case 'download': return 'Download';
      case 'settings': return 'Settings';
    }
  }

  protected get computedAriaLabel(): string {
    return this.label || this.defaultTitle;
  }

  protected handleClick(event: MouseEvent): void {
    if (!this.disabled) {
      this.clicked.emit(event);
    }
  }
}
