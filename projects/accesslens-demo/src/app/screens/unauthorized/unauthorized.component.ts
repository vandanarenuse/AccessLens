import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AccessLensService } from 'accesslens';
import { ADMIN_PROFILE } from '../../configs/permission-configs';

@Component({
  selector: 'app-unauthorized-screen',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="unauthorized-card" [class.granted-card]="hasAdminPermission()">
      @if (hasAdminPermission()) {
        <div class="icon-circle granted-icon">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            <polyline points="9 12 11 14 15 10"></polyline>
          </svg>
        </div>
        <h2 class="granted-heading">Permission Available — Ready to Continue</h2>
        <p class="description">
          Your current demo profile has the required <code>users:manage</code> permission. You can now navigate to the protected Admin Area.
        </p>

        <div class="resolved-notice" role="status">
          <strong>Permissions Available:</strong>
          <p>
            Your in-memory state now holds <code>users:manage</code>. The route guard will now allow entry to the protected route.
          </p>
        </div>

        <div class="action-buttons">
          <a routerLink="/admin" class="btn btn-success proceed-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              <polyline points="9 12 11 14 15 10"></polyline>
            </svg>
            <span>Proceed to Admin Area (/admin)</span>
          </a>
          <a routerLink="/dashboard" class="btn btn-secondary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Return to Dashboard</span>
          </a>
          <a routerLink="/reports" class="btn btn-secondary">
            Reports Screen
          </a>
        </div>
      } @else {
        <div class="icon-circle denied-icon">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <h2 class="denied-heading">Access Denied: Authorization Required</h2>
        <p class="description">
          You don't currently have the required permission to access this area. You were redirected here because the attempted route requires permissions not held by your active profile.
        </p>

        <div class="required-token-badge">
          <span class="required-label">Required Permission:</span>
          <code>users:manage</code>
        </div>

        <div class="fail-closed-notice" role="alert">
          <strong>Fail-Closed Behavior:</strong>
          <p>
            AccessLens route guards evaluate permissions deterministically and fail closed.
            When a required permission (such as <code>users:manage</code>) is missing or uninitialized,
            the router automatically executes a <code>RedirectCommand</code> to this safe fallback view.
          </p>
        </div>

        <div class="action-buttons">
          <button class="btn btn-primary" (click)="simulateAdminProfile()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="8.5" cy="7" r="4"></circle>
              <polyline points="17 11 19 13 23 9"></polyline>
            </svg>
            <span>Switch Demo Profile to Admin &amp; Open /admin</span>
          </button>
          <a routerLink="/dashboard" class="btn btn-secondary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            <span>Return to Dashboard</span>
          </a>
          <a routerLink="/reports" class="btn btn-secondary">
            Reports Screen
          </a>
        </div>
      }
    </div>
  `,
  styles: [`
    .unauthorized-card {
      max-width: 620px;
      margin: 2.5rem auto;
      background: #ffffff;
      border: 1px solid rgba(254, 202, 202, 0.8);
      border-radius: 18px;
      padding: 2.5rem 2rem;
      text-align: center;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04);
      transition: all 0.2s ease;
    }
    .unauthorized-card.granted-card {
      border-color: rgba(187, 247, 208, 0.9);
      box-shadow: 0 4px 20px rgba(16, 185, 129, 0.06);
    }
    .icon-circle {
      width: 68px;
      height: 68px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2rem;
      margin: 0 auto 1.5rem auto;
    }
    .icon-circle.denied-icon {
      background: #fef2f2;
      border: 2px solid #fee2e2;
    }
    .icon-circle.granted-icon {
      background: #ecfdf5;
      border: 2px solid #d1fae5;
    }
    h2.denied-heading {
      color: #991b1b;
      margin: 0 0 0.75rem 0;
      font-family: var(--font-sans);
      font-size: 1.45rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    h2.granted-heading {
      color: #047857;
      margin: 0 0 0.75rem 0;
      font-family: var(--font-sans);
      font-size: 1.45rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .description {
      color: #475569;
      font-family: var(--font-sans);
      font-size: 0.9rem;
      line-height: 1.5;
      margin: 0 0 1.5rem 0;
    }
    .required-token-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      padding: 0.45rem 1rem;
      border-radius: 9999px;
      margin-bottom: 1.5rem;
      font-size: 0.825rem;
    }
    .required-label {
      color: #64748b;
      font-weight: 600;
    }
    .required-token-badge code {
      color: #b91c1c;
      background: #fee2e2;
      padding: 0.15rem 0.45rem;
      border-radius: 4px;
      font-weight: 700;
    }
    .fail-closed-notice {
      background: #fff1f2;
      border: 1px solid #fecdd3;
      border-radius: 12px;
      padding: 1.15rem;
      text-align: left;
      font-size: 0.85rem;
      color: #881337;
      margin-bottom: 2rem;
    }
    .fail-closed-notice p {
      margin: 0.4rem 0 0 0;
      line-height: 1.45;
    }
    .resolved-notice {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      border-radius: 12px;
      padding: 1.15rem;
      text-align: left;
      font-size: 0.85rem;
      color: #166534;
      margin-bottom: 2rem;
    }
    .resolved-notice p {
      margin: 0.4rem 0 0 0;
      line-height: 1.45;
    }
    .action-buttons {
      display: flex;
      gap: 1rem;
      justify-content: center;
      flex-wrap: wrap;
    }
  `],
})
export class UnauthorizedScreen {
  private readonly accessLens = inject(AccessLensService);
  private readonly router = inject(Router);

  // Reactive signal indicating whether 'users:manage' is currently held in memory
  protected readonly hasAdminPermission = this.accessLens.has('users:manage');

  /**
   * Demo simulation helper: Sets in-memory permissions to Admin profile and retries navigation.
   * This is strictly a demo convenience; production applications must re-authenticate with the server.
   */
  protected simulateAdminProfile(): void {
    this.accessLens.set(ADMIN_PROFILE.permissions);
    this.router.navigate(['/admin']);
  }
}



