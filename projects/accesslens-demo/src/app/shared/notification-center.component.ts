import { Component, inject } from '@angular/core';
import { NotificationService } from './notification.service';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  template: `
    <div class="notification-region" aria-label="Notifications">
      @for (item of notificationService.notifications(); track item.id) {
        <div
          class="toast-card"
          [class]="'toast-card toast-' + item.type"
          [attr.role]="item.type === 'error' ? 'alert' : 'status'"
          [attr.aria-live]="item.type === 'error' ? 'assertive' : 'polite'"
          aria-atomic="true"
        >
          <span class="toast-icon" aria-hidden="true">
            @switch (item.type) {
              @case ('success') {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                  <polyline points="22 4 12 14.01 9 11.01"></polyline>
                </svg>
              }
              @case ('error') {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="15" y1="9" x2="9" y2="15"></line>
                  <line x1="9" y1="9" x2="15" y2="15"></line>
                </svg>
              }
              @case ('warning') {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                  <line x1="12" y1="9" x2="12" y2="13"></line>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
              }
              @default {
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="16" x2="12" y2="12"></line>
                  <line x1="12" y1="8" x2="12.01" y2="8"></line>
                </svg>
              }
            }
          </span>

          <div class="toast-body">
            <span class="toast-label">{{ item.label }}</span>
            <p class="toast-message">{{ item.message }}</p>
          </div>

          <button
            type="button"
            class="toast-dismiss"
            [attr.aria-label]="'Dismiss ' + item.label + ' notification'"
            (click)="notificationService.dismiss(item.id)"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .notification-region {
      position: fixed;
      bottom: 1.25rem;
      right: 1.25rem;
      z-index: 1000;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      width: min(400px, calc(100vw - 2.5rem));
      pointer-events: none;
    }
    .toast-card {
      pointer-events: auto;
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.85rem 1rem;
      border-radius: 12px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.12);
      font-family: var(--font-sans);
    }
    .toast-success {
      background: #ecfdf5;
      border-color: #a7f3d0;
      color: #065f46;
    }
    .toast-error {
      background: #fef2f2;
      border-color: #fecaca;
      color: #991b1b;
    }
    .toast-warning {
      background: #fffbeb;
      border-color: #fde68a;
      color: #92400e;
    }
    .toast-info {
      background: #eff6ff;
      border-color: #bfdbfe;
      color: #1e40af;
    }
    .toast-icon {
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .toast-body {
      flex: 1;
      min-width: 0;
    }
    .toast-label {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 0.15rem;
    }
    .toast-message {
      margin: 0;
      font-size: 0.85rem;
      line-height: 1.4;
      color: #1e293b;
    }
    .toast-dismiss {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      flex-shrink: 0;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: inherit;
      cursor: pointer;
      padding: 0;
      transition: background-color 0.15s ease;
    }
    .toast-dismiss:hover {
      background: rgba(15, 23, 42, 0.08);
    }
    .toast-dismiss:focus-visible {
      outline: 2px solid #2563eb;
      outline-offset: 2px;
    }
  `],
})
export class NotificationCenterComponent {
  protected readonly notificationService = inject(NotificationService);
}
