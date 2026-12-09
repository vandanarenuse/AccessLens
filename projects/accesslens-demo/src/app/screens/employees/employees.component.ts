import { Component, computed, inject, signal, HostListener } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AccessLensService, HasPermissionDirective } from 'accesslens';
import { AccessMaskPipe, FieldAccessRule } from 'accesslens/masking';
import { ActionButtonComponent } from '../../shared/action-button.component';
import { NotificationService } from '../../shared/notification.service';

/**
 * Fictional employee record model for in-memory enterprise dashboard.
 */
export interface EmployeeRecord {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string;
  readonly salary: string;
  readonly role: string;
  readonly department: string;
  readonly status: 'Active' | 'On Leave' | 'Inactive';
  readonly joinedDate: string;
}

const INITIAL_EMPLOYEES: readonly EmployeeRecord[] = [
  {
    id: 'EMP-001',
    name: 'Alex Rivera',
    email: 'alex.rivera@enterprise.corp',
    phone: '+1-555-010-4101',
    salary: '$145,000',
    role: 'Principal Systems Architect',
    department: 'Engineering & Technology',
    status: 'Active',
    joinedDate: 'Jan 2022',
  },
  {
    id: 'EMP-002',
    name: 'Sam Chen',
    email: 'sam.chen@enterprise.corp',
    phone: '+1-555-010-4102',
    salary: '$118,000',
    role: 'Senior QA Automation Engineer',
    department: 'Product Assurance',
    status: 'Active',
    joinedDate: 'Mar 2023',
  },
  {
    id: 'EMP-003',
    name: 'Morgan Bailey',
    email: 'morgan.bailey@enterprise.corp',
    phone: '+1-555-010-4103',
    salary: '$124,000',
    role: 'People Operations Manager',
    department: 'Human Resources',
    status: 'Active',
    joinedDate: 'Jul 2021',
  },
  {
    id: 'EMP-004',
    name: 'Taylor Jordan',
    email: 'taylor.jordan@enterprise.corp',
    phone: '+1-555-010-4104',
    salary: '$132,000',
    role: 'Compliance & Audit Lead',
    department: 'Corporate Governance',
    status: 'On Leave',
    joinedDate: 'Nov 2020',
  },
  {
    id: 'EMP-005',
    name: 'Jordan Lee',
    email: 'jordan.lee@enterprise.corp',
    phone: '+1-555-010-4105',
    salary: '$129,000',
    role: 'DevOps & Infrastructure Analyst',
    department: 'Cloud Infrastructure',
    status: 'Active',
    joinedDate: 'Feb 2024',
  },
];

@Component({
  selector: 'app-employees-screen',
  standalone: true,
  imports: [HasPermissionDirective, AccessMaskPipe, FormsModule, ActionButtonComponent],
  template: `
    <div class="screen-container">
      <!-- Screen Header -->
      <div class="screen-header">
        <div class="header-titles">
          <h2>Enterprise Employee Management</h2>
          <p class="subtitle">
            Enterprise staff directory demonstrating granular UI visibility via <code>*hasPermission</code>
            and fine-grained role controls (Create, Edit, Delete).
          </p>
        </div>

        <!-- Add Employee Action (Requires 'employees:create') -->
        <div class="header-action">
          <div *hasPermission="'employees:create'; else addDisabled">
            <button class="btn btn-primary add-employee-btn" (click)="onAddEmployee()">
              ➕ Add New Employee
            </button>
          </div>
          <ng-template #addDisabled>
            <div class="action-restricted-hint" role="note">
              <span>🔒 Creation requires <code>employees:create</code></span>
            </div>
          </ng-template>
        </div>
      </div>

      <!-- Enterprise Dashboard Metric Summary Cards: 4-Column Grid -->
      <div class="metrics-grid">
        <!-- Card 1: Total Staff -->
        <div class="metric-card">
          <div class="metric-card-top">
            <span class="metric-label">Total Staff</span>
            <span class="metric-dots" aria-hidden="true">⋯</span>
          </div>
          <div class="metric-card-mid">
            <span class="metric-value">{{ employees().length }}</span>
            <div class="metric-circle-icon icon-bg-blue" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
          </div>
          <div class="metric-bottom-row">
            <span class="metric-trend trend-blue">↗ 92.4% Avg</span>
            <span class="metric-sub">Active Enterprise Staff</span>
          </div>
        </div>

        <!-- Card 2: Departments -->
        <div class="metric-card">
          <div class="metric-card-top">
            <span class="metric-label">Departments</span>
            <span class="metric-dots" aria-hidden="true">⋯</span>
          </div>
          <div class="metric-card-mid">
            <span class="metric-value">4</span>
            <div class="metric-circle-icon icon-bg-green" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="4" y="2" width="16" height="20" rx="2" ry="2"></rect>
                <line x1="9" y1="22" x2="9" y2="22.01"></line>
                <line x1="15" y1="22" x2="15" y2="22.01"></line>
                <line x1="12" y1="18" x2="12" y2="18.01"></line>
              </svg>
            </div>
          </div>
          <div class="metric-bottom-row">
            <span class="metric-trend trend-amber">↓↑ 60.2% Avg</span>
            <span class="metric-sub">Cross-Functional Units</span>
          </div>
        </div>

        <!-- Card 3: Operations Health -->
        <div class="metric-card">
          <div class="metric-card-top">
            <span class="metric-label">Operations Health</span>
            <span class="metric-dots" aria-hidden="true">⋯</span>
          </div>
          <div class="metric-card-mid">
            <span class="metric-value">99.8%</span>
            <div class="metric-circle-icon icon-bg-amber" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
              </svg>
            </div>
          </div>
          <div class="metric-bottom-row">
            <span class="metric-trend trend-red">↘ 09.4% Avg</span>
            <span class="metric-sub">SLA Uptime & Compliance</span>
          </div>
        </div>

        <!-- Card 4: Administrative Tier (Multi-permission strategy check) -->
        <div class="metric-card metric-card-admin">
          <div class="metric-card-top">
            <span class="metric-label">Administrative Tier</span>
            <span class="metric-dots" aria-hidden="true">⋯</span>
          </div>
          <div class="metric-card-mid">
            <div class="tier-value-container">
              <div *hasPermission="['employees:create', 'users:manage']; strategy: 'all'; else tieredPartial">
                <span class="metric-value metric-value-granted">Full Admin</span>
              </div>
              <ng-template #tieredPartial>
                <div *hasPermission="['employees:view', 'reports:view']; strategy: 'any'; else tieredNone">
                  <span class="metric-value metric-value-staff">Staff Viewer</span>
                </div>
              </ng-template>
              <ng-template #tieredNone>
                <span class="metric-value metric-value-denied">Restricted</span>
              </ng-template>
            </div>
            <div class="metric-circle-icon icon-bg-rose" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#e11d48" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
            </div>
          </div>
          <div class="metric-bottom-row">
            <div *hasPermission="['employees:create', 'users:manage']; strategy: 'all'; else subPartial" class="tier-trend-group">
              <span class="metric-trend trend-green">↗ 92.4% Avg</span>
              <span class="metric-sub text-success">Strategy: ALL verified</span>
            </div>
            <ng-template #subPartial>
              <div *hasPermission="['employees:view', 'reports:view']; strategy: 'any'; else subNone" class="tier-trend-group">
                <span class="metric-trend trend-blue">→ 44.7% Avg</span>
                <span class="metric-sub text-muted">Strategy: ANY matched</span>
              </div>
            </ng-template>
            <ng-template #subNone>
              <div class="tier-trend-group">
                <span class="metric-trend trend-red">↘ Zero held</span>
                <span class="metric-sub text-danger">Zero permissions held</span>
              </div>
            </ng-template>
          </div>
        </div>
      </div>

      <!-- Main Directory Section (Requires 'employees:view') -->
      <section class="card directory-card" *hasPermission="'employees:view'; else noViewAccess">
        <div class="directory-toolbar">
          <div class="search-box">
            <span class="search-icon">🔍</span>
            <input
              type="text"
              class="search-input"
              placeholder="Search employees by name, role, or department..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              aria-label="Search employees directory"
            />
          </div>

          <div class="directory-status-bar">
            <span class="records-count">
              Showing <strong>{{ filteredEmployees().length }}</strong> of {{ employees().length }} records
            </span>
          </div>
        </div>

        <!-- Employee Table -->
        @if (filteredEmployees().length === 0) {
          <div class="empty-state" role="status">
            <span class="empty-icon">📂</span>
            <h4>No Employees Found</h4>
            <p>No employee records matched your search query <code>"{{ searchQuery() }}"</code>.</p>
            <button class="btn btn-secondary btn-sm" (click)="searchQuery.set('')">Clear Search Filter</button>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="employee-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Employee Name</th>
                  <th>Department</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (emp of filteredEmployees(); track emp.id) {
                  <tr class="employee-row">
                    <td class="emp-id"><code>{{ emp.id }}</code></td>
                    <td class="emp-name">
                      <div class="name-block">
                        <strong>{{ emp.name }}</strong>
                        <span class="email-sub">{{ emp.email }}</span>
                      </div>
                    </td>
                    <td>{{ emp.department }}</td>
                    <td>{{ emp.role }}</td>
                    <td>
                      <span
                        class="status-pill"
                        [class.status-active]="emp.status === 'Active'"
                        [class.status-leave]="emp.status === 'On Leave'"
                      >
                        {{ emp.status }}
                      </span>
                    </td>
                    <td class="actions-cell">
                      <!-- Standardized Circular Action Buttons: View, Edit, Delete -->
                      <div class="action-btn-group">
                        <!-- View (Light-blue circular button with eye outline icon) -->
                        <app-action-button
                          actionType="view"
                          label="View employee details"
                          (clicked)="onViewEmployee(emp)"
                        />

                        <!-- Edit (Light-green circular button with pencil outline icon) - Requires 'employees:edit' -->
                        <div *hasPermission="'employees:edit'">
                          <app-action-button
                            actionType="edit"
                            label="Edit employee"
                            (clicked)="onEditEmployee(emp)"
                          />
                        </div>

                        <!-- Delete (Light-red circular button with trash outline icon) - Requires 'employees:delete' -->
                        <div *hasPermission="'employees:delete'">
                          <app-action-button
                            actionType="delete"
                            label="Delete employee"
                            (clicked)="onDeleteEmployee(emp)"
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <!-- Field-Level Display Masking Table (accesslens/masking) -->
      <section class="card masking-card" aria-label="Sensitive Employee Data Masking">
        <div class="masking-header">
          <div>
            <h3>Sensitive Employee Data Display (<code>accessMask</code>)</h3>
            <p class="masking-subtitle">
              Demonstrates <code>full</code>, <code>email</code>, and <code>last4</code> masking via
              <code>accesslens/masking</code> across roles, configurations, and direct permissions.
            </p>
          </div>
        </div>
        <div class="masking-security-note" role="note">
          <strong>Frontend Presentation Control Only:</strong> Real applications must authorize and redact sensitive
          fields on the backend server before transmitting API responses.
        </div>
        <div class="table-responsive">
          <table class="masking-table">
            <thead>
              <tr>
                <th>Employee Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Salary</th>
              </tr>
            </thead>
            <tbody>
              @for (emp of filteredEmployees(); track emp.id) {
                <tr class="masking-row">
                  <td><strong>{{ emp.name }}</strong></td>
                  <td class="mask-email">{{ emp.email | accessMask: emailMaskRule }}</td>
                  <td class="mask-phone">{{ emp.phone | accessMask: phoneMaskRule }}</td>
                  <td class="mask-salary">{{ emp.salary | accessMask: salaryMaskRule }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- Employee Details Modal View -->
      @if (viewingEmployee(); as emp) {
        <div class="modal-backdrop" tabindex="-1" (click)="viewingEmployee.set(null)" (keydown.escape)="viewingEmployee.set(null)">
          <div class="modal-card" (click)="$event.stopPropagation()" (keydown.enter)="$event.stopPropagation()" role="dialog" aria-modal="true" aria-labelledby="modal-view-title" tabindex="-1">
            <div class="modal-header">
              <div class="modal-title-wrap">
                <span class="modal-icon-bubble">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                </span>
                <div>
                  <h3 id="modal-view-title" class="modal-title">{{ emp.name }}</h3>
                  <span class="modal-subtitle">Employee Details ({{ emp.id }})</span>
                </div>
              </div>
              <button class="modal-close-btn" (click)="viewingEmployee.set(null)" aria-label="Close dialog">✕</button>
            </div>

            <div class="modal-body">
              <div class="detail-grid">
                <div class="detail-item">
                  <span class="detail-label">Email Address</span>
                  <strong class="detail-value">{{ emp.email }}</strong>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Department</span>
                  <strong class="detail-value">{{ emp.department }}</strong>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Designation / Role</span>
                  <strong class="detail-value">{{ emp.role }}</strong>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Employment Status</span>
                  <span class="status-pill" [class.status-active]="emp.status === 'Active'" [class.status-leave]="emp.status === 'On Leave'">
                    {{ emp.status }}
                  </span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Joined Date</span>
                  <strong class="detail-value">{{ emp.joinedDate }}</strong>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button class="btn btn-secondary btn-sm" (click)="viewingEmployee.set(null)">Close</button>
            </div>
          </div>
        </div>
      }

      <!-- Fallback when 'employees:view' is missing (e.g. Guest profile) -->
      <ng-template #noViewAccess>
        <div class="card card-restricted" role="alert">
          <div class="restricted-icon">🔒</div>
          <h3>Employee Directory Restricted</h3>
          <p>
            You are currently viewing this application without the <code>employees:view</code> permission.
            Guest users cannot view enterprise employee records.
          </p>
          <p class="restricted-hint">
            Please switch to the <strong>Staff</strong> (Read-Only) or <strong>Admin</strong> (Full Access) profile
            using the active profile switcher in the top bar.
          </p>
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
    .screen-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: 1rem;
    }
    .header-titles h2 {
      margin: 0 0 0.4rem 0;
      color: #0f172a;
      font-size: 1.5rem;
    }
    .subtitle {
      color: #64748b;
      margin: 0;
      font-size: 0.9rem;
      line-height: 1.4;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
    }
    @media (max-width: 1100px) {
      .metrics-grid {
        grid-template-columns: repeat(2, 1fr);
      }
    }
    @media (max-width: 640px) {
      .metrics-grid {
        grid-template-columns: 1fr;
      }
    }
    .metric-card {
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.85);
      border-radius: 19px;
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 156px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.02);
      transition: transform 0.15s ease, box-shadow 0.15s ease;
      box-sizing: border-box;
    }
    .metric-card:hover {
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.05);
    }
    .metric-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .metric-label {
      font-size: 14px;
      font-weight: 600;
      color: #64748b;
      letter-spacing: -0.01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .metric-dots {
      color: #94a3b8;
      font-size: 1.15rem;
      letter-spacing: -1px;
      line-height: 1;
      user-select: none;
    }
    .metric-card-mid {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 6px 0;
      gap: 12px;
    }
    .metric-value {
      font-size: 28px;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.15;
      letter-spacing: -0.02em;
    }
    .metric-value-granted {
      color: #166534;
      font-size: 22px;
    }
    .metric-value-staff {
      color: #1e40af;
      font-size: 22px;
    }
    .metric-value-denied {
      color: #991b1b;
      font-size: 22px;
    }
    .tier-value-container {
      min-width: 0;
      display: flex;
      align-items: center;
    }
    .metric-circle-icon {
      width: 44px;
      height: 44px;
      min-width: 44px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .icon-bg-blue {
      background-color: #ebf3fe;
    }
    .icon-bg-green {
      background-color: #e6f8ee;
    }
    .icon-bg-amber {
      background-color: #fef6e6;
    }
    .icon-bg-rose {
      background-color: #feecee;
    }
    .metric-bottom-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      flex-wrap: wrap;
      margin-top: 14px;
      line-height: 1.3;
    }
    .tier-trend-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .metric-trend {
      font-weight: 600;
      font-size: 13px;
      white-space: nowrap;
    }
    .trend-blue { color: #2563eb; }
    .trend-amber { color: #d97706; }
    .trend-red { color: #dc2626; }
    .trend-green { color: #16a34a; }
    .metric-sub {
      font-size: 12.5px;
      color: #64748b;
      white-space: nowrap;
    }
    .text-success { color: #166534 !important; }
    .text-danger { color: #991b1b !important; }
    .text-muted { color: #64748b !important; }
    .card {
      background: #ffffff;
      border: 1px solid rgba(226, 232, 240, 0.7);
      border-radius: 18px;
      padding: 1.5rem;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.02);
    }
    .directory-toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .search-box {
      display: flex;
      align-items: center;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 9999px;
      padding: 0.45rem 1rem;
      min-width: 300px;
      flex: 1;
      max-width: 480px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.02);
    }
    .search-icon {
      margin-right: 0.5rem;
      font-size: 0.9rem;
      color: #94a3b8;
    }
    .search-input {
      border: none;
      background: transparent;
      outline: none;
      width: 100%;
      font-size: 0.875rem;
      color: #1e293b;
    }
    .records-count {
      font-size: 0.85rem;
      color: #64748b;
    }
    .table-responsive {
      overflow-x: auto;
    }
    .employee-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
    }
    .employee-table th, .employee-table td {
      padding: 0.85rem 1.15rem;
      text-align: left;
      border-bottom: 1px solid #f1f5f9;
    }
    .employee-table th {
      background: #f8fafc;
      color: #475569;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 0.72rem;
      letter-spacing: 0.05em;
    }
    .employee-row {
      transition: background 0.15s ease;
    }
    .employee-row:hover {
      background: #f8fafc;
    }
    .name-block {
      display: flex;
      flex-direction: column;
    }
    .email-sub {
      font-size: 0.75rem;
      color: #94a3b8;
    }
    .status-pill {
      font-size: 0.75rem;
      font-weight: 600;
      padding: 0.2rem 0.5rem;
      border-radius: 9999px;
      background: #f1f5f9;
      color: #475569;
    }
    .status-active {
      background: #dcfce7;
      color: #166534;
    }
    .status-leave {
      background: #fef3c7;
      color: #92400e;
    }
    .actions-cell {
      position: relative;
      text-align: right;
    }
    .action-menu-container {
      position: relative;
      display: inline-block;
    }
    .action-menu-trigger {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: transparent;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.15s ease;
    }
    .action-menu-trigger:hover,
    .action-menu-trigger[aria-expanded="true"] {
      background: #f1f5f9;
      color: #0f172a;
      border-color: #e2e8f0;
    }
    .action-dropdown-menu {
      position: absolute;
      right: 0;
      top: calc(100% + 4px);
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08), 0 1px 3px rgba(15, 23, 42, 0.04);
      min-width: 130px;
      padding: 0.35rem 0;
      display: flex;
      flex-direction: column;
      z-index: 50;
    }
    .menu-item {
      display: flex;
      align-items: center;
      gap: 0.65rem;
      width: 100%;
      padding: 0.5rem 0.85rem;
      border: none;
      background: transparent;
      font-size: 0.825rem;
      font-weight: 500;
      color: #475569;
      cursor: pointer;
      text-align: left;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .menu-item:hover,
    .menu-item:focus-visible {
      background: #f8fafc;
      color: #0f172a;
      outline: none;
    }
    .menu-item-danger:hover,
    .menu-item-danger:focus-visible {
      background: #fef2f2 !important;
      color: #ef4444 !important;
    }
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 1rem;
    }
    .modal-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 18px;
      width: 100%;
      max-width: 480px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
      padding: 1.5rem;
      display: flex;
      flex-direction: column;
      gap: 1.25rem;
    }
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .modal-title-wrap {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .modal-icon-bubble {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #eff6ff;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .modal-title {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 700;
      color: #0f172a;
    }
    .modal-subtitle {
      font-size: 0.75rem;
      color: #64748b;
    }
    .modal-close-btn {
      background: transparent;
      border: none;
      font-size: 1.1rem;
      color: #94a3b8;
      cursor: pointer;
      padding: 0.25rem;
    }
    .modal-close-btn:hover {
      color: #0f172a;
    }
    .detail-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }
    .detail-item {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .detail-label {
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #64748b;
    }
    .detail-value {
      font-size: 0.875rem;
      color: #0f172a;
    }
    .modal-footer {
      display: flex;
      justify-content: flex-end;
      gap: 0.75rem;
      padding-top: 0.5rem;
      border-top: 1px solid #f1f5f9;
    }
    .action-restricted-hint {
      font-size: 0.8rem;
      color: #64748b;
      background: #f8fafc;
      padding: 0.4rem 0.75rem;
      border: 1px dashed #cbd5e1;
      border-radius: 6px;
    }
    .empty-state {
      padding: 3rem 1rem;
      text-align: center;
      color: #64748b;
    }
    .empty-icon {
      font-size: 2.5rem;
      margin-bottom: 0.5rem;
      display: block;
    }
    .empty-state h4 {
      margin: 0 0 0.5rem 0;
      color: #1e293b;
    }
    .card-restricted {
      text-align: center;
      padding: 3rem 2rem;
      border-color: #fecdd3;
      background: #fff5f5;
    }
    .restricted-icon {
      font-size: 2.5rem;
      margin-bottom: 0.5rem;
    }
    .card-restricted h3 {
      color: #991b1b;
      margin: 0 0 0.5rem 0;
    }
    .card-restricted p {
      color: #475569;
      max-width: 500px;
      margin: 0 auto 0.75rem auto;
      line-height: 1.4;
    }
    .restricted-hint {
      font-size: 0.85rem;
      color: #881337 !important;
    }
    .masking-card {
      margin-top: 0.5rem;
    }
    .masking-header h3 {
      margin: 0 0 0.25rem 0;
      font-size: 1.05rem;
      color: #0f172a;
    }
    .masking-subtitle {
      margin: 0 0 0.75rem 0;
      font-size: 0.85rem;
      color: #64748b;
    }
    .masking-security-note {
      font-size: 0.8rem;
      color: #475569;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 0.65rem 0.9rem;
      margin-bottom: 1rem;
    }
    .masking-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
    }
    .masking-table th,
    .masking-table td {
      text-align: left;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #f1f5f9;
    }
    .masking-table th {
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      background: #f8fafc;
    }
  `],
})
export class EmployeesScreen {
  protected readonly accessLens = inject(AccessLensService);
  private readonly notifications = inject(NotificationService);

  protected readonly emailMaskRule: FieldAccessRule = {
    full: { permissions: ['users:manage', 'employees:edit'], strategy: 'any' },
    masked: 'employees:view',
    strategy: 'email',
  };

  protected readonly phoneMaskRule: FieldAccessRule = {
    full: 'users:manage',
    masked: 'employees:view',
    strategy: 'last4',
  };

  protected readonly salaryMaskRule: FieldAccessRule = {
    full: { permissions: ['users:manage', 'settings:write'], strategy: 'all' },
    masked: 'employees:create',
    strategy: 'full',
  };

  // In-memory sample employees signal
  protected readonly employees = signal<readonly EmployeeRecord[]>(INITIAL_EMPLOYEES);

  // Reactive search query filter
  protected readonly searchQuery = signal<string>('');

  // Currently viewed employee record for details modal
  protected readonly viewingEmployee = signal<EmployeeRecord | null>(null);

  // Filtered employees computed reactively from employees and searchQuery
  protected readonly filteredEmployees = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const list = this.employees();
    if (!q) {
      return list;
    }
    return list.filter(
      (emp) =>
        emp.name.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q) ||
        emp.department.toLowerCase().includes(q)
    );
  });

  protected onViewEmployee(emp: EmployeeRecord): void {
    this.viewingEmployee.set(emp);
  }

  @HostListener('document:keydown.escape')
  protected onEscapePress(): void {
    if (this.viewingEmployee()) {
      this.viewingEmployee.set(null);
    }
  }

  protected onAddEmployee(): void {
    const newId = `EMP-00${this.employees().length + 1}`;
    const newEmp: EmployeeRecord = {
      id: newId,
      name: 'New Candidate',
      email: `candidate.${this.employees().length + 1}@enterprise.corp`,
      phone: '+1-555-010-4199',
      salary: '$110,000',
      role: 'Software Engineer',
      department: 'Engineering & Technology',
      status: 'Active',
      joinedDate: 'Oct 2026',
    };
    this.employees.set([newEmp, ...this.employees()]);
  }

  protected onEditEmployee(emp: EmployeeRecord): void {
    this.notifications.info(`[AccessLens Demo] Edit triggered for ${emp.name} (${emp.id}). Permitted via 'employees:edit'.`);
  }

  protected onDeleteEmployee(emp: EmployeeRecord): void {
    this.employees.set(this.employees().filter((e) => e.id !== emp.id));
  }
}

