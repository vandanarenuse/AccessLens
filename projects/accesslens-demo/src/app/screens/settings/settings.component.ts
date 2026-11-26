import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AccessLensService } from 'accesslens';
import { ActionButtonComponent } from '../../shared/action-button.component';
import { ADMIN_PROFILE, ANONYMOUS_PROFILE, CONFIGURATION_A, CONFIGURATION_B, STAFF_PROFILE } from '../../configs/permission-configs';

@Component({
  selector: 'app-settings-screen',
  standalone: true,
  imports: [CommonModule, ActionButtonComponent],
  template: `
    <div class="settings-container">
      <div class="screen-header">
        <div class="title-with-badge">
          <h2>Permission Settings & Engine Configuration</h2>
          <span class="badge badge-settings">Runtime Control</span>
        </div>
        <p class="subtitle">
          Manage dynamic in-memory permission tokens, switch demo profiles, inspect runtime signal snapshots,
          and test pure evaluator rule behavior in real time.
        </p>
      </div>

      <!-- Quick Profile Switcher Strip -->
      <div class="card profile-select-card">
        <div class="profile-strip-header">
          <div>
            <h3>Active Role Profile</h3>
            <span class="card-subtitle">Select a predefined profile or customize tokens below</span>
          </div>
          <div class="profile-quick-buttons">
            <button
              class="btn btn-sm"
              [class.btn-primary]="isCurrentProfile('admin')"
              [class.btn-secondary]="!isCurrentProfile('admin')"
              (click)="setProfile('admin')"
            >
              Admin (Full Access)
            </button>
            <button
              class="btn btn-sm"
              [class.btn-primary]="isCurrentProfile('staff')"
              [class.btn-secondary]="!isCurrentProfile('staff')"
              (click)="setProfile('staff')"
            >
              Staff (Restricted)
            </button>
            <button
              class="btn btn-sm"
              [class.btn-danger]="isCurrentProfile('guest')"
              [class.btn-secondary]="!isCurrentProfile('guest')"
              (click)="setProfile('guest')"
            >
              Guest (Zero Tokens)
            </button>
          </div>
        </div>
      </div>

      <!-- Application Permission Configurations Card (KRA Mandatory Setups) -->
      <div class="card app-configs-card">
        <div class="card-title-row">
          <div class="card-icon-title">
            <span class="icon-bubble icon-purple">📋</span>
            <div>
              <h3>Application Permission Configurations</h3>
              <span class="card-subtitle">Two genuine application-level permission setups</span>
            </div>
          </div>
          <div class="profile-quick-buttons">
            <button
              class="btn btn-sm btn-apply-a"
              [class.btn-primary]="isCurrentConfig('CONFIG_A')"
              [class.btn-secondary]="!isCurrentConfig('CONFIG_A')"
              (click)="applyConfig('CONFIG_A')"
            >
              Apply Configuration A
            </button>
            <button
              class="btn btn-sm btn-apply-b"
              [class.btn-primary]="isCurrentConfig('CONFIG_B')"
              [class.btn-secondary]="!isCurrentConfig('CONFIG_B')"
              (click)="applyConfig('CONFIG_B')"
            >
              Apply Configuration B
            </button>
          </div>
        </div>

        <div class="config-comparison-grid">
          <div class="config-box" [class.config-box-active]="isCurrentConfig('CONFIG_A')">
            <div class="config-box-header">
              <strong>{{ configA.name }}</strong>
              @if (isCurrentConfig('CONFIG_A')) {
                <span class="badge badge-held">Active</span>
              }
            </div>
            <p class="config-desc">{{ configA.description }}</p>
            <div class="token-pill-list">
              @for (p of configA.permissions; track p) {
                <code class="token-pill">{{ p }}</code>
              }
            </div>
          </div>

          <div class="config-box" [class.config-box-active]="isCurrentConfig('CONFIG_B')">
            <div class="config-box-header">
              <strong>{{ configB.name }}</strong>
              @if (isCurrentConfig('CONFIG_B')) {
                <span class="badge badge-held">Active</span>
              }
            </div>
            <p class="config-desc">{{ configB.description }}</p>
            <div class="token-pill-list">
              @for (p of configB.permissions; track p) {
                <code class="token-pill">{{ p }}</code>
              }
            </div>
          </div>
        </div>
      </div>

      <div class="settings-grid">
        <!-- Card 1: Live Token Toggle Matrix -->
        <section class="card token-matrix-card">
          <div class="card-title-row">
            <div class="card-icon-title">
              <span class="icon-bubble icon-blue">⚙️</span>
              <div>
                <h3>Dynamic Token Matrix</h3>
                <span class="card-subtitle">Toggle individual in-memory permission tokens</span>
              </div>
            </div>
            <div class="matrix-actions">
              <div class="action-btn-group">
                <app-action-button
                  actionType="settings"
                  label="Engine Re-sync"
                  (clicked)="onResync()"
                />
                <app-action-button
                  actionType="delete"
                  label="Clear All Permissions"
                  (clicked)="accessLens.clear()"
                />
              </div>
              <button class="btn btn-sm btn-success" (click)="grantAll()">Grant All</button>
              <button class="btn btn-sm btn-danger" (click)="accessLens.clear()">Clear All</button>
            </div>
          </div>

          <div class="tokens-list">
            @for (token of allKnownTokens; track token) {
              <label class="token-toggle-row" [class.token-active]="isHeld(token)">
                <div class="token-info">
                  <div class="token-title-row">
                    <code>{{ token }}</code>
                    @if (isHeld(token)) {
                      <span class="token-status-held">✓ Held</span>
                    } @else {
                      <span class="token-status-denied">✗ Revoked</span>
                    }
                  </div>
                  <span class="token-desc">{{ getTokenDescription(token) }}</span>
                </div>
                <input
                  type="checkbox"
                  class="toggle-checkbox"
                  [checked]="isHeld(token)"
                  (change)="onToggleToken(token, $event)"
                  [attr.aria-label]="'Toggle ' + token"
                />
              </label>
            }
          </div>
        </section>

        <!-- Card 2: In-Memory Snapshot Inspector -->
        <section class="card snapshot-card">
          <div class="card-title-row">
            <div class="card-icon-title">
              <span class="icon-bubble icon-purple">🔍</span>
              <div>
                <h3>Store Diagnostic Snapshot</h3>
                <span class="card-subtitle">Encapsulated immutable WeakMap state</span>
              </div>
            </div>
            <span class="badge badge-held">{{ heldCount() }} Tokens Held</span>
          </div>

          <pre class="json-viewer">{{ getSnapshotJson() }}</pre>

          <div class="security-note">
            <span class="note-icon">🛡️</span>
            <p>
              <strong>Tamper Resistance:</strong> Snapshot sets are decoupled from internal storage.
              Direct prototype mutation or reflection calls are safely rejected.
            </p>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .settings-container {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }
    .screen-header h2 {
      margin: 0;
      font-size: 1.4rem;
      font-weight: 700;
      color: #0f172a;
    }
    .title-with-badge {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .subtitle {
      color: #64748b;
      font-size: 0.875rem;
      margin: 0.35rem 0 0;
    }
    .badge {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.2rem 0.6rem;
      border-radius: 9999px;
    }
    .badge-settings {
      background: #eff6ff;
      color: #2563eb;
    }
    .badge-held {
      background: #ecfdf5;
      color: #059669;
    }
    .settings-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }
    @media (max-width: 900px) {
      .settings-grid {
        grid-template-columns: 1fr;
      }
    }
    .card {
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.7);
      border-radius: 18px;
      padding: 1.5rem;
      box-shadow: 0 2px 12px rgba(15, 23, 42, 0.03);
    }
    .card-title-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.25rem;
    }
    .card-icon-title {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .icon-bubble {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
    }
    .icon-blue { background: #eff6ff; }
    .icon-purple { background: #f5f3ff; }
    .card-icon-title h3 {
      margin: 0;
      font-size: 1rem;
      font-weight: 700;
      color: #1e293b;
    }
    .card-subtitle {
      font-size: 0.75rem;
      color: #94a3b8;
    }
    .tokens-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }
    .token-toggle-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 1rem;
      background: #f8fafc;
      border-radius: 10px;
      border: 1px solid #f1f5f9;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .token-toggle-row:hover {
      background: #f1f5f9;
    }
    .token-info {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }
    .token-info code {
      font-size: 0.85rem;
      font-weight: 700;
      color: #0f172a;
    }
    .token-desc {
      font-size: 0.75rem;
      color: #64748b;
    }
    .toggle-checkbox {
      width: 18px;
      height: 18px;
      accent-color: #2563eb;
      cursor: pointer;
    }
    .json-viewer {
      background: #0f172a;
      color: #38bdf8;
      padding: 1rem;
      border-radius: 12px;
      font-family: monospace;
      font-size: 0.85rem;
      overflow-x: auto;
      margin: 0;
    }
    .profile-select-card {
      padding: 1.25rem 1.5rem;
    }
    .profile-strip-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .profile-strip-header h3 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 700;
      color: #0f172a;
    }
    .profile-quick-buttons {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .token-title-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .token-status-held {
      font-size: 0.72rem;
      font-weight: 700;
      color: #16a34a;
      background: #dcfce7;
      padding: 0.1rem 0.45rem;
      border-radius: 9999px;
    }
    .token-status-denied {
      font-size: 0.72rem;
      font-weight: 700;
      color: #94a3b8;
      background: #f1f5f9;
      padding: 0.1rem 0.45rem;
      border-radius: 9999px;
    }
    .token-toggle-row.token-active {
      border-color: #bfdbfe;
      background: #f0f7ff;
    }
    .security-note {
      margin-top: 1rem;
      background: #eff6ff;
      border-left: 3px solid #3b82f6;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      display: flex;
      gap: 0.6rem;
      font-size: 0.8rem;
      color: #1e40af;
    }
    .security-note p {
      margin: 0;
      line-height: 1.4;
    }
    .app-configs-card {
      margin-bottom: 0.5rem;
    }
    .config-comparison-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.25rem;
    }
    @media (max-width: 900px) {
      .config-comparison-grid {
        grid-template-columns: 1fr;
      }
    }
    .config-box {
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 1.2rem;
      background: #f8fafc;
      transition: all 0.2s ease;
    }
    .config-box-active {
      border-color: #3b82f6;
      background: #f0f7ff;
      box-shadow: 0 0 0 1px #3b82f6;
    }
    .config-box-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.5rem;
    }
    .config-box-header strong {
      font-size: 0.95rem;
      color: #0f172a;
    }
    .config-desc {
      font-size: 0.8rem;
      color: #64748b;
      margin: 0 0 0.8rem;
      line-height: 1.4;
    }
    .token-pill-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
    }
    .token-pill {
      font-size: 0.72rem;
      font-weight: 600;
      background: #ffffff;
      color: #1e293b;
      padding: 0.2rem 0.5rem;
      border-radius: 6px;
      border: 1px solid #cbd5e1;
    }
  `],
})
export class SettingsScreen {
  protected readonly accessLens = inject(AccessLensService);

  protected readonly configA = CONFIGURATION_A;
  protected readonly configB = CONFIGURATION_B;

  protected readonly allKnownTokens: readonly string[] = [
    'employees:view',
    'employees:create',
    'employees:edit',
    'employees:delete',
    'reports:view',
    'reports:export',
    'users:manage',
    'settings:write',
  ];

  protected isCurrentProfile(profile: 'admin' | 'staff' | 'guest'): boolean {
    const size = this.accessLens.snapshot().size;
    if (profile === 'admin') return size === 8;
    if (profile === 'staff') {
      const snap = this.accessLens.snapshot();
      return size === 2 && snap.has('employees:view') && snap.has('reports:view');
    }
    if (profile === 'guest') return size === 0;
    return false;
  }

  protected setProfile(profile: 'admin' | 'staff' | 'guest'): void {
    if (profile === 'admin') {
      this.accessLens.set(ADMIN_PROFILE.permissions);
    } else if (profile === 'staff') {
      this.accessLens.set(STAFF_PROFILE.permissions);
    } else {
      this.accessLens.clear();
    }
  }

  protected isCurrentConfig(code: 'CONFIG_A' | 'CONFIG_B'): boolean {
    const snap = this.accessLens.snapshot();
    const target = code === 'CONFIG_A' ? this.configA.permissions : this.configB.permissions;
    if (snap.size !== target.length) return false;
    return target.every((t) => snap.has(t));
  }

  protected applyConfig(code: 'CONFIG_A' | 'CONFIG_B'): void {
    const target = code === 'CONFIG_A' ? this.configA.permissions : this.configB.permissions;
    this.accessLens.set(target);
  }

  protected isHeld(token: string): boolean {
    return this.accessLens.snapshot().has(token);
  }

  protected grantAll(): void {
    this.accessLens.set(this.allKnownTokens);
  }

  protected heldCount(): number {
    return this.accessLens.snapshot().size;
  }

  protected onToggleToken(token: string, event: Event): void {
    const isChecked = (event.target as HTMLInputElement).checked;
    if (isChecked) {
      this.accessLens.grant(token);
    } else {
      this.accessLens.revoke(token);
    }
  }

  protected getTokenDescription(token: string): string {
    switch (token) {
      case 'employees:view': return 'Grants read-only access to employee directory';
      case 'employees:create': return 'Permits adding new candidates to enterprise roster';
      case 'employees:edit': return 'Permits editing employee role, status, and details';
      case 'employees:delete': return 'Permits deleting employee records';
      case 'reports:view': return 'Grants access to operational summary reports';
      case 'reports:export': return 'Permits downloading CSV dataset and financial analytics';
      case 'users:manage': return 'Authorizes access to protected /admin user management';
      case 'settings:write': return 'Authorizes updating system configuration';
      default: return 'Dynamic permission token';
    }
  }

  protected onResync(): void {
    alert('AccessLens: Engine state re-synchronized.');
  }

  protected getSnapshotJson(): string {
    const tokens = Array.from(this.accessLens.snapshot());
    return JSON.stringify(
      {
        totalHeld: tokens.length,
        permissions: tokens,
        engine: 'AccessLens In-Memory Signal Store',
      },
      null,
      2
    );
  }
}

