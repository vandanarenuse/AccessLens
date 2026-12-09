import { PermissionToken, RolePermissionMap } from 'accesslens';

/**
 * Strongly typed centralized demo permission constants.
 */
export const APP_PERMISSIONS = {
  EMPLOYEES_VIEW: 'employees:view',
  EMPLOYEES_CREATE: 'employees:create',
  EMPLOYEES_EDIT: 'employees:edit',
  EMPLOYEES_DELETE: 'employees:delete',
  REPORTS_VIEW: 'reports:view',
  REPORTS_EXPORT: 'reports:export',
  USERS_MANAGE: 'users:manage',
  SETTINGS_WRITE: 'settings:write',
} as const;

export type AppPermission = typeof APP_PERMISSIONS[keyof typeof APP_PERMISSIONS];

/**
 * Model representing a user profile role in the demo application.
 */
export interface UserRoleProfile {
  readonly id: 'admin' | 'staff' | 'anonymous';
  readonly name: string;
  readonly roleLabel: string;
  readonly description: string;
  readonly permissions: readonly PermissionToken[];
}

/**
 * Configuration 1: Administrator Profile
 * Grants full administrative, operational, and employee management access.
 */
export const ADMIN_PROFILE: UserRoleProfile = {
  id: 'admin',
  name: 'Alex Rivera (Administrator)',
  roleLabel: 'Admin',
  description: 'Unrestricted access: manage employees, view & export reports, configure user accounts, and update system settings.',
  permissions: [
    APP_PERMISSIONS.EMPLOYEES_VIEW,
    APP_PERMISSIONS.EMPLOYEES_CREATE,
    APP_PERMISSIONS.EMPLOYEES_EDIT,
    APP_PERMISSIONS.EMPLOYEES_DELETE,
    APP_PERMISSIONS.REPORTS_VIEW,
    APP_PERMISSIONS.REPORTS_EXPORT,
    APP_PERMISSIONS.USERS_MANAGE,
    APP_PERMISSIONS.SETTINGS_WRITE,
  ],
};

/**
 * Configuration 2: Staff Member Profile
 * Grants read-only operational and employee directory access. Restricts modification and admin routes.
 */
export const STAFF_PROFILE: UserRoleProfile = {
  id: 'staff',
  name: 'Sam Chen (Staff Member)',
  roleLabel: 'Staff',
  description: 'Restricted access: can view employees directory and operational reports, but cannot create/edit/delete or access user admin.',
  permissions: [
    APP_PERMISSIONS.EMPLOYEES_VIEW,
    APP_PERMISSIONS.REPORTS_VIEW,
  ],
};

/**
 * Unauthenticated / Guest Profile
 * Simulates a logged out user session with zero permissions.
 */
export const ANONYMOUS_PROFILE: UserRoleProfile = {
  id: 'anonymous',
  name: 'Unauthenticated Guest',
  roleLabel: 'Guest (Logged Out)',
  description: 'Zero permissions held. All protected routes and UI capabilities are hidden/blocked.',
  permissions: [],
};

/**
 * Model representing an Application Permission Configuration.
 * Represents distinct domain-level application permission setups.
 */
export interface ApplicationPermissionConfig {
  readonly id: 'config-a' | 'config-b';
  readonly code: 'CONFIG_A' | 'CONFIG_B';
  readonly name: string;
  readonly description: string;
  readonly permissions: readonly PermissionToken[];
}

/**
 * Genuine Application Permission Configuration A: Workforce Operations Setup
 * Configures permissions for personnel directory operations and baseline reporting:
 * - employees:view
 * - employees:create
 * - reports:view
 */
export const CONFIGURATION_A: ApplicationPermissionConfig = {
  id: 'config-a',
  code: 'CONFIG_A',
  name: 'Configuration A (Workforce Operations)',
  description: 'Personnel operations setup granting directory view, new employee creation, and operational report viewing.',
  permissions: [
    APP_PERMISSIONS.EMPLOYEES_VIEW,
    APP_PERMISSIONS.EMPLOYEES_CREATE,
    APP_PERMISSIONS.REPORTS_VIEW,
  ],
};

/**
 * Genuine Application Permission Configuration B: Analytics & Compliance Setup
 * Configures permissions for reporting analytics and dataset exports:
 * - employees:view
 * - reports:view
 * - reports:export
 */
export const CONFIGURATION_B: ApplicationPermissionConfig = {
  id: 'config-b',
  code: 'CONFIG_B',
  name: 'Configuration B (Analytics & Compliance)',
  description: 'Analytics setup granting directory view, operational report viewing, and CSV dataset export capabilities.',
  permissions: [
    APP_PERMISSIONS.EMPLOYEES_VIEW,
    APP_PERMISSIONS.REPORTS_VIEW,
    APP_PERMISSIONS.REPORTS_EXPORT,
  ],
};

export const APPLICATION_CONFIGS: readonly ApplicationPermissionConfig[] = [
  CONFIGURATION_A,
  CONFIGURATION_B,
];

/**
 * Role-to-permission mapping registered with `provideAccessLens({ roleMap })`
 * to demonstrate runtime role resolution and overlapping-permission union semantics.
 */
export const DEMO_ROLE_MAP: RolePermissionMap = {
  Admin: ADMIN_PROFILE.permissions,
  WorkforceManager: CONFIGURATION_A.permissions,
  AnalyticsLead: CONFIGURATION_B.permissions,
  Staff: STAFF_PROFILE.permissions,
  Guest: [],
};


