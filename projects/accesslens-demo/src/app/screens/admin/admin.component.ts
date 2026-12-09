import { Component, inject } from '@angular/core';
import { AccessLensService, HasPermissionDirective } from 'accesslens';
import { ActionButtonComponent } from '../../shared/action-button.component';
import { NotificationService } from '../../shared/notification.service';

@Component({
  selector: 'app-admin-screen',
  standalone: true,
  imports: [HasPermissionDirective, ActionButtonComponent],
  template: `
    <div class="screen-container">
      <div class="screen-header">
        <div class="title-with-badge">
          <h2>User Administration & System Configuration</h2>
          <span class="badge badge-admin">Protected Route (/admin)</span>
        </div>
        <p class="subtitle">
          This route is guarded by <code>permissionGuard({{ '{' }} permissions: ['users:manage'], redirectTo: '/unauthorized' {{ '}' }})</code>.
          Access was allowed because your active profile holds <code>users:manage</code>.
        </p>
      </div>

      <div class="security-banner">
        <span class="banner-icon">🛡️</span>
        <div class="banner-text">
          <strong>Architecture Security Policy:</strong>
          <span>
            This route guard (<code>permissionGuard</code>) prevents unauthorized client-side rendering. Enterprise backends
            must independently verify authorization tokens on every HTTP API invocation.
          </span>
        </div>
      </div>

      <!-- Manage Users Section -->
      <section class="card">
        <div class="section-header-row">
          <div>
            <h3>Managed Organization Members</h3>
            <p class="section-desc">Active workforce accounts subject to role-based access delegation.</p>
          </div>
          <span class="member-count-badge">3 Total Members</span>
        </div>

        <div *hasPermission="'users:manage'; else runtimeRevokedNotice">
          <div class="table-responsive">
            <table class="user-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Email</th>
                  <th>Assigned Role</th>
                  <th>Status</th>
                  <th style="text-align: right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <div class="member-cell">
                      <span class="avatar-circle">AR</span>
                      <div class="member-info">
                        <strong>Alex Rivera</strong>
                        <span class="member-sub">Engineering Lead</span>
                      </div>
                    </div>
                  </td>
                  <td class="email-cell">alex&#64;example.com</td>
                  <td><span class="badge badge-role">Administrator</span></td>
                  <td><span class="badge badge-active">Active</span></td>
                  <td style="text-align: right;">
                    <div class="action-btn-group" style="justify-content: flex-end;">
                      <app-action-button
                        actionType="view"
                        label="View Alex Rivera profile"
                        (clicked)="onViewMember('Alex Rivera')"
                      />
                      <div *hasPermission="'settings:write'; else noWrite">
                        <app-action-button
                          actionType="edit"
                          label="Edit Settings"
                          (clicked)="onEditMember('Alex Rivera')"
                        />
                      </div>
                      <ng-template #noWrite><span class="text-muted text-xs">No write permission</span></ng-template>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td>
                    <div class="member-cell">
                      <span class="avatar-circle avatar-blue">SC</span>
                      <div class="member-info">
                        <strong>Sam Chen</strong>
                        <span class="member-sub">Staff Analyst</span>
                      </div>
                    </div>
                  </td>
                  <td class="email-cell">sam&#64;example.com</td>
                  <td><span class="badge badge-role">Staff Member</span></td>
                  <td><span class="badge badge-active">Active</span></td>
                  <td style="text-align: right;">
                    <div class="action-btn-group" style="justify-content: flex-end;">
                      <app-action-button
                        actionType="view"
                        label="View Sam Chen profile"
                        (clicked)="onViewMember('Sam Chen')"
                      />
                      <div *hasPermission="'settings:write'; else noWriteSam">
                        <app-action-button
                          actionType="edit"
                          label="Edit Settings"
                          (clicked)="onEditMember('Sam Chen')"
                        />
                      </div>
                      <ng-template #noWriteSam><span class="text-muted text-xs">No write permission</span></ng-template>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td>
                    <div class="member-cell">
                      <span class="avatar-circle avatar-purple">TJ</span>
                      <div class="member-info">
                        <strong>Taylor Jordan</strong>
                        <span class="member-sub">Compliance Auditor</span>
                      </div>
                    </div>
                  </td>
                  <td class="email-cell">taylor&#64;example.com</td>
                  <td><span class="badge badge-role">Auditor</span></td>
                  <td><span class="badge badge-inactive">Inactive</span></td>
                  <td style="text-align: right;">
                    <div class="action-btn-group" style="justify-content: flex-end;">
                      <app-action-button
                        actionType="view"
                        label="View Taylor Jordan profile"
                        (clicked)="onViewMember('Taylor Jordan')"
                      />
                      <div *hasPermission="'settings:write'; else noWriteTaylor">
                        <app-action-button
                          actionType="edit"
                          label="Edit Settings"
                          (clicked)="onEditMember('Taylor Jordan')"
                        />
                      </div>
                      <ng-template #noWriteTaylor><span class="text-muted text-xs">No write permission</span></ng-template>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <ng-template #runtimeRevokedNotice>
          <div class="revocation-alert-box" role="alert">
            <span class="revocation-icon">⚠️</span>
            <div class="revocation-content">
              <strong>Administrative Access Suspended:</strong>
              <p>
                The <code>users:manage</code> permission was revoked at runtime. Member data and management controls
                have been reactively retracted from this view. Any subsequent navigation will be blocked by <code>permissionGuard</code>.
              </p>
            </div>
          </div>
        </ng-template>
      </section>

      <!-- Advanced System Controls -->
      <section class="card">
        <h3>System Operations & Simulation</h3>
        <p class="section-desc">Test live permission revocation and observer reactive route guard enforcement:</p>
        <div class="button-group">
          <button class="btn btn-danger" (click)="revokeUserManage()">
            ⚠️ Revoke 'users:manage' at Runtime
          </button>
          <span class="hint">
            Removes <code>users:manage</code> from in-memory store. Subsequent navigation to <code>/admin</code> will redirect to <code>/unauthorized</code>.
          </span>
        </div>
      </section>
    </div>
  `,
  styles: [`
    .screen-container {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .title-with-badge {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .screen-header h2 {
      margin: 0;
      color: #0f172a;
      font-size: 1.45rem;
      font-weight: 800;
    }
    .subtitle {
      color: #64748b;
      margin-top: 0.4rem;
      font-size: 0.875rem;
    }
    .badge {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
    }
    .badge-admin { background: #fee2e2; color: #991b1b; }
    .badge-role { background: #f1f5f9; color: #334155; }
    .badge-active { background: #dcfce7; color: #166534; }
    .badge-inactive { background: #f3f4f6; color: #6b7280; }
    .security-banner {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      padding: 1.15rem 1.25rem;
      border-radius: 14px;
      display: flex;
      gap: 0.85rem;
      align-items: flex-start;
      font-size: 0.875rem;
      color: #1e40af;
    }
    .banner-icon { font-size: 1.35rem; line-height: 1; }
    .banner-text { line-height: 1.45; }
    .banner-text strong { display: inline-block; margin-right: 0.35rem; }
    .card {
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.75);
      border-radius: 18px;
      padding: 1.5rem;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.02);
    }
    .section-header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.25rem;
    }
    .card h3 {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 700;
      color: #0f172a;
    }
    .section-desc {
      color: #64748b;
      font-size: 0.825rem;
      margin: 0.25rem 0 0 0;
    }
    .member-count-badge {
      background: #f1f5f9;
      color: #475569;
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
    }
    .table-responsive {
      overflow-x: auto;
      border-radius: 12px;
      border: 1px solid #f1f5f9;
    }
    .user-table {
      width: 100%;
      border-collapse: collapse;
    }
    .user-table th, .user-table td {
      text-align: left;
      padding: 0.85rem 1.15rem;
      border-bottom: 1px solid #f1f5f9;
      font-size: 0.875rem;
      vertical-align: middle;
    }
    .user-table th {
      background: #f8fafc;
      color: #475569;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 0.72rem;
      letter-spacing: 0.05em;
    }
    .member-cell {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }
    .avatar-circle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #eff6ff;
      color: #2563eb;
      font-weight: 700;
      font-size: 0.825rem;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid #bfdbfe;
    }
    .avatar-blue {
      background: #ecfeff;
      color: #0891b2;
      border-color: #a5f3fc;
    }
    .avatar-purple {
      background: #f5f3ff;
      color: #7c3aed;
      border-color: #ddd6fe;
    }
    .member-info {
      display: flex;
      flex-direction: column;
    }
    .member-info strong {
      color: #0f172a;
      font-size: 0.875rem;
    }
    .member-sub {
      color: #64748b;
      font-size: 0.75rem;
    }
    .email-cell {
      color: #475569;
      font-family: ui-monospace, monospace;
      font-size: 0.825rem;
    }
    .action-btn-group {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      font-size: 0.85rem;
      font-weight: 600;
      border-radius: 8px;
      border: 1px solid transparent;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .btn-danger {
      background: #ef4444;
      color: #ffffff;
    }
    .btn-danger:hover {
      background: #dc2626;
    }
    .button-group {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-top: 1rem;
      flex-wrap: wrap;
    }
    .hint {
      color: #64748b;
      font-size: 0.825rem;
    }
    .text-muted {
      color: #94a3b8;
      font-size: 0.85rem;
    }
    .revocation-alert-box {
      margin-top: 1rem;
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-radius: 12px;
      padding: 1.25rem;
      display: flex;
      gap: 0.85rem;
      align-items: flex-start;
      color: #991b1b;
    }
    .revocation-icon { font-size: 1.5rem; }
    .revocation-content p {
      margin: 0.35rem 0 0;
      font-size: 0.85rem;
      line-height: 1.4;
      color: #b91c1c;
    }
  `],
})
export class AdminScreen {
  private readonly accessLens = inject(AccessLensService);
  private readonly notifications = inject(NotificationService);

  protected onViewMember(name: string): void {
    this.notifications.info(`[AccessLens Demo] Viewing details for ${name}.`);
  }

  protected onEditMember(name: string): void {
    this.notifications.success(`[AccessLens Demo] Edit settings for ${name}. Permitted via 'settings:write'.`);
  }

  protected revokeUserManage(): void {
    this.accessLens.revoke('users:manage');
    this.notifications.warning(
      "AccessLens: 'users:manage' has been revoked at runtime! If you navigate away or click /admin, you will be blocked."
    );
  }
}

