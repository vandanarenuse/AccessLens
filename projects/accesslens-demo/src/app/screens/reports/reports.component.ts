import { Component, inject } from '@angular/core';
import { AccessLensService, HasPermissionDirective } from 'accesslens';
import { ActionButtonComponent } from '../../shared/action-button.component';
import { APP_PERMISSIONS } from '../../configs/permission-configs';

@Component({
  selector: 'app-reports-screen',
  standalone: true,
  imports: [HasPermissionDirective, ActionButtonComponent],
  template: `
    <div class="screen-container">
      <div class="screen-header">
        <div class="header-titles">
          <h2>Financial & Operational Reports</h2>
          <p class="subtitle">
            Enterprise analytics dashboard demonstrating granular template visibility via
            <code>*hasPermission</code> structural directives and reactive Angular Signals with <code>&#64;if</code>.
          </p>
        </div>
      </div>

      <!-- General Reports Section (Requires 'reports:view') -->
      <section class="card reports-main-card" *hasPermission="'reports:view'; else noViewAccess">
        <div class="card-header">
          <div class="header-info">
            <h3>Quarterly Performance & Fiscal Overview</h3>
            <span class="badge badge-success">Read Access Granted (reports:view)</span>
          </div>
          <div class="action-btn-group">
            <app-action-button
              actionType="view"
              label="View performance insights"
              (clicked)="onViewInsights()"
            />
            <div *hasPermission="'reports:export'">
              <app-action-button
                actionType="download"
                label="Download dataset report"
                (clicked)="onExportClick()"
              />
            </div>
          </div>
        </div>

        <!-- Metric KPI Cards Row inside Reports -->
        <div class="reports-kpi-grid">
          <div class="report-kpi-item">
            <span class="kpi-label">Gross Revenue (Q3)</span>
            <strong class="kpi-value">$1,420,000</strong>
            <span class="kpi-trend text-success">↑ +14.2% YoY</span>
          </div>
          <div class="report-kpi-item">
            <span class="kpi-label">Processed Volume</span>
            <strong class="kpi-value">12,450</strong>
            <span class="kpi-trend text-blue">↗ 99.98% Uptime</span>
          </div>
          <div class="report-kpi-item">
            <span class="kpi-label">Operating Margin</span>
            <strong class="kpi-value">34.2%</strong>
            <span class="kpi-trend text-success">↑ +2.8% QoQ</span>
          </div>
          <div class="report-kpi-item">
            <span class="kpi-label">Audit Status</span>
            <strong class="kpi-value">Verified</strong>
            <span class="kpi-trend text-muted">SOX Compliant</span>
          </div>
        </div>

        <!-- Feature 1: Export CSV Toolbar (Requires 'reports:export') using *hasPermission -->
        <div class="export-toolbar-card">
          <div class="export-toolbar-left">
            <div class="export-icon-bubble">📥</div>
            <div class="export-text">
              <strong>Dataset Export Capabilities</strong>
              <p>Download full row-level transactional records in CSV format for offline financial modeling.</p>
            </div>
          </div>
          <div class="export-toolbar-right">
            <div *hasPermission="'reports:export'; else exportDisabled" class="export-permitted-wrap">
              <div class="action-btn-group">
                <app-action-button
                  actionType="download"
                  label="Download Full Dataset (CSV)"
                  (clicked)="onExportClick()"
                />
                <button class="btn btn-primary btn-sm" (click)="onExportClick()">
                  <span>📥</span> Export Full Dataset (CSV)
                </button>
              </div>
            </div>
            <ng-template #exportDisabled>
              <div class="disabled-action-banner" role="status" aria-live="polite">
                <app-action-button
                  actionType="download"
                  label="CSV Export Restricted"
                  [disabled]="true"
                />
                <span class="restricted-text">CSV Export requires <code>reports:export</code></span>
              </div>
            </ng-template>
          </div>
        </div>

        <!-- Feature 2: Advanced Analytics Section using Angular Signals & @if -->
        <div class="analytics-card">
          <div class="analytics-header">
            <h4>Executive Analytics & Financial Telemetry</h4>
            <span class="badge badge-info">Control Flow: &#64;if (accessLens.has('reports:export')())</span>
          </div>
          @if (accessLens.has('reports:export')()) {
            <div class="analytics-content granted">
              <div class="analytics-row">
                <div class="analytics-stat">
                  <span class="stat-name">Executive Analytics:</span>
                  <span class="stat-desc">Gross Revenue: $1,420,000 | Net Margin: 34.2% | Growth: +14% YoY</span>
                </div>
                <span class="badge badge-success">Confidential Data Unlocked</span>
              </div>
            </div>
          } @else {
            <div class="analytics-content restricted" role="alert">
              <p>⚠️ Detailed revenue analytics are hidden. Requires <code>reports:export</code>.</p>
            </div>
          }
        </div>

        <!-- Feature 3: Multi-permission checks (ANY vs ALL Policy Matrix) -->
        <div class="policy-eval-section">
          <h4>Policy Evaluation Showcase (Evaluator Strategies)</h4>
          <div class="multi-check-grid">
            <div class="check-card">
              <div class="check-card-header">
                <h5>Check Strategy: ALL</h5>
                <span class="strategy-badge">strategy: 'all'</span>
              </div>
              <p class="check-requirement">Requires both: <code>['reports:view', 'reports:export']</code></p>
              <div *hasPermission="['reports:view', 'reports:export']; strategy: 'all'; else multiAllFailed">
                <div class="pill pill-success">✓ ALL conditions met: You have both permissions.</div>
              </div>
              <ng-template #multiAllFailed>
                <div class="pill pill-danger">✗ Denied: Missing at least one required permission.</div>
              </ng-template>
            </div>

            <div class="check-card">
              <div class="check-card-header">
                <h5>Check Strategy: ANY</h5>
                <span class="strategy-badge">strategy: 'any'</span>
              </div>
              <p class="check-requirement">Requires at least one: <code>['reports:export', 'settings:write']</code></p>
              <div *hasPermission="['reports:export', 'settings:write']; strategy: 'any'; else multiAnyFailed">
                <div class="pill pill-success">✓ ANY condition met: You hold at least one permission.</div>
              </div>
              <ng-template #multiAnyFailed>
                <div class="pill pill-danger">✗ Denied: You hold neither permission.</div>
              </ng-template>
            </div>
          </div>
        </div>
      </section>

      <!-- Fallback when reports:view is missing (e.g. logged out) -->
      <ng-template #noViewAccess>
        <div class="card card-warning" role="alert">
          <h3>Access Denied</h3>
          <p>You do not hold <code>reports:view</code>. Please switch to an authorized profile (Admin or Staff) using the top switcher.</p>
        </div>
      </ng-template>
    </div>
  `,
  styles: [`
    .screen-container {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .screen-header h2 {
      margin: 0 0 0.4rem 0;
      color: #0f172a;
      font-size: 1.45rem;
      font-weight: 800;
    }
    .subtitle {
      color: #64748b;
      margin: 0;
      font-size: 0.875rem;
      line-height: 1.4;
    }
    .card {
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.75);
      border-radius: 18px;
      padding: 1.5rem;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.02);
    }
    .reports-main-card {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #f1f5f9;
      padding-bottom: 1rem;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .card-header h3 {
      margin: 0 0 0.25rem 0;
      font-size: 1.15rem;
      font-weight: 700;
      color: #0f172a;
    }
    .badge {
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
      display: inline-block;
    }
    .badge-success { background: #ecfdf5; color: #047857; }
    .badge-info { background: #eff6ff; color: #1d4ed8; }
    .action-btn-group {
      display: flex;
      align-items: center;
      gap: 0.75rem;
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
    .btn-primary {
      background: #2563eb;
      color: #ffffff;
    }
    .btn-primary:hover {
      background: #1d4ed8;
    }
    .btn-sm {
      padding: 0.4rem 0.85rem;
      font-size: 0.8rem;
    }
    
    /* Reports KPI Grid */
    .reports-kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }
    .report-kpi-item {
      background: #f8fafc;
      border: 1px solid #edf2f7;
      border-radius: 12px;
      padding: 1rem 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .kpi-label {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
    }
    .kpi-value {
      font-size: 1.35rem;
      font-weight: 800;
      color: #0f172a;
    }
    .kpi-trend {
      font-size: 0.8rem;
      font-weight: 600;
    }
    .text-success { color: #16a34a; }
    .text-blue { color: #2563eb; }
    .text-muted { color: #94a3b8; }

    /* Export Toolbar Card */
    .export-toolbar-card {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 1.15rem 1.25rem;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .export-toolbar-left {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .export-icon-bubble {
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
    }
    .export-text strong {
      display: block;
      color: #0f172a;
      font-size: 0.95rem;
      margin-bottom: 0.15rem;
    }
    .export-text p {
      margin: 0;
      color: #64748b;
      font-size: 0.825rem;
    }
    .export-toolbar-right {
      display: flex;
      align-items: center;
    }
    .export-permitted-wrap {
      display: flex;
      align-items: center;
    }
    .disabled-action-banner {
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 0.75rem;
      font-size: 0.85rem;
    }
    .restricted-text {
      color: #dc2626;
      font-size: 0.825rem;
    }

    /* Analytics Card */
    .analytics-card {
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 1.25rem;
      background: #ffffff;
    }
    .analytics-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .analytics-header h4 {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
      color: #0f172a;
    }
    .analytics-content {
      padding: 1rem 1.15rem;
      border-radius: 10px;
    }
    .analytics-content.granted {
      background: #f0fdf4;
      border-left: 4px solid #22c55e;
    }
    .analytics-content.restricted {
      background: #fef2f2;
      border-left: 4px solid #ef4444;
      color: #991b1b;
      font-size: 0.875rem;
    }
    .analytics-content.restricted p {
      margin: 0;
    }
    .analytics-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .analytics-stat .stat-name {
      font-weight: 700;
      color: #166534;
      margin-right: 0.5rem;
      font-size: 0.9rem;
    }
    .analytics-stat .stat-desc {
      color: #14532d;
      font-size: 0.85rem;
    }

    /* Policy Evaluation Matrix */
    .policy-eval-section {
      border-top: 1px solid #f1f5f9;
      padding-top: 1.25rem;
    }
    .policy-eval-section h4 {
      margin: 0 0 1rem 0;
      font-size: 1rem;
      font-weight: 700;
      color: #0f172a;
    }
    .multi-check-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 1.25rem;
    }
    .check-card {
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 1.25rem;
      background: #ffffff;
      box-shadow: 0 1px 3px rgba(0,0,0,0.02);
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .check-card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .check-card-header h5 {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 700;
      color: #0f172a;
    }
    .strategy-badge {
      font-size: 0.72rem;
      font-weight: 600;
      background: #eff6ff;
      color: #1e40af;
      padding: 0.2rem 0.5rem;
      border-radius: 6px;
      font-family: monospace;
    }
    .check-requirement {
      font-size: 0.825rem;
      color: #64748b;
      margin: 0;
    }
    .pill {
      font-size: 0.825rem;
      font-weight: 600;
      padding: 0.6rem 0.85rem;
      border-radius: 8px;
    }
    .pill-success { background: #dcfce7; color: #15803d; }
    .pill-danger { background: #fee2e2; color: #b91c1c; }
    .card-warning {
      background: #fffbeb;
      border-color: #fef3c7;
      color: #92400e;
      border-radius: 18px;
      padding: 1.5rem;
    }
  `],
})
export class ReportsScreen {
  protected readonly accessLens = inject(AccessLensService);

  protected onViewInsights(): void {
    alert('AccessLens: Quarterly performance insights loaded.');
  }

  protected onExportClick(): void {
    alert('AccessLens: CSV export simulated successfully!');
  }
}

