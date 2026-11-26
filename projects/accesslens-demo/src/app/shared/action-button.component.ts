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
    .action-btn,
    .action-icon-btn {
      width: 36px;
      height: 36px;
      min-width: 36px;
      min-height: 36px;
      border-radius: 50%;
      border: 0;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      transition: all 0.15s ease-in-out;
      outline: none;
      position: relative;
    }
    .action-btn:focus-visible,
    .action-icon-btn:focus-visible {
      outline: 2px solid #3b82f6;
      outline-offset: 2px;
    }
    .action-btn svg,
    .action-icon-btn svg {
      transition: transform 0.15s ease;
    }
    .action-btn:hover:not(:disabled) svg,
    .action-icon-btn:hover:not(:disabled) svg {
      transform: scale(1.12);
    }
    /* View: light-blue #E8F1FF, icon #4F83FF */
    .action-btn-view,
    .action-icon-btn--view {
      background-color: #E8F1FF;
      color: #4F83FF;
    }
    .action-btn-view:hover:not(:disabled),
    .action-icon-btn--view:hover:not(:disabled) {
      background-color: #dbeafe;
      color: #2563eb;
      box-shadow: 0 2px 8px rgba(79, 131, 255, 0.28);
    }
    /* Edit: light-green #E3F9EA, icon #16A34A */
    .action-btn-edit,
    .action-icon-btn--edit {
      background-color: #E3F9EA;
      color: #16A34A;
    }
    .action-btn-edit:hover:not(:disabled),
    .action-icon-btn--edit:hover:not(:disabled) {
      background-color: #cff3dc;
      color: #15803d;
      box-shadow: 0 2px 8px rgba(22, 163, 74, 0.28);
    }
    /* Delete: light-red #FFE5E7, icon #EF4444 */
    .action-btn-delete,
    .action-icon-btn--delete {
      background-color: #FFE5E7;
      color: #EF4444;
    }
    .action-btn-delete:hover:not(:disabled),
    .action-icon-btn--delete:hover:not(:disabled) {
      background-color: #fed7da;
      color: #dc2626;
      box-shadow: 0 2px 8px rgba(239, 68, 68, 0.28);
    }
    /* Download: light-purple #F3E8FF, icon #9333EA */
    .action-btn-download,
    .action-icon-btn--download {
      background-color: #F3E8FF;
      color: #9333EA;
    }
    .action-btn-download:hover:not(:disabled),
    .action-icon-btn--download:hover:not(:disabled) {
      background-color: #e9d5ff;
      color: #7e22ce;
      box-shadow: 0 2px 8px rgba(147, 51, 234, 0.28);
    }
    /* Settings: light-blue #EFF6FF, icon #2563EB */
    .action-btn-settings,
    .action-icon-btn--settings {
      background-color: #EFF6FF;
      color: #2563EB;
    }
    .action-btn-settings:hover:not(:disabled),
    .action-icon-btn--settings:hover:not(:disabled) {
      background-color: #dbeafe;
      color: #1d4ed8;
      box-shadow: 0 2px 8px rgba(37, 99, 235, 0.28);
    }
    .action-btn:disabled,
    .action-icon-btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
      box-shadow: none !important;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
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
