/**
 * Public API Surface of AccessLens
 */

// Strongly typed models, interfaces, and validation guards
export type {
  EvaluationReasonCode,
  EvaluationResult,
  PermissionCheck,
  PermissionStrategy,
  PermissionToken,
} from './lib/types/permission-types';

export {
  isValidPermissionStrategy,
  isValidPermissionToken,
} from './lib/types/permission-types';

// Pure central permission evaluator
export { evaluatePermissionCheck } from './lib/evaluator/permission-evaluator';

// Developer-facing permission configuration validator
export type {
  ConfigurationValidationIssue,
  ConfigurationValidationResult,
  PermissionValidationOptions,
  RolePermissionMap,
  RolePermissionValidationResult,
  ValidationSeverity,
} from './lib/validator/permission-validator';
export {
  validatePermissionConfiguration,
  validateRolePermissionMap,
} from './lib/validator/permission-validator';

// Global configuration and safe diagnostics provider
export type {
  AccessDeniedDiagnosticEvent,
  AccessDeniedDiagnosticSource,
  AccessLensConfig,
} from './lib/config/accesslens-config';
export {
  ACCESS_LENS_CONFIG,
  provideAccessLens,
} from './lib/config/accesslens-config';

// Developer testing utilities
export type { AccessLensTestHarness, AccessLensTestingConfig } from './lib/testing';
export {
  createAccessLensTestHarness,
  provideAccessLensTesting,
} from './lib/testing';

// Reactive in-memory permission store
export { PermissionStore } from './lib/store/permission-store';

// Primary reactive Angular service API
export { AccessLensService } from './lib/services/accesslens.service';

// Structural directive for template UI visibility
export { HasPermissionDirective } from './lib/directives/has-permission.directive';

// Functional route protection guard and configuration
export type { RoutePermissionConfig } from './lib/guards/permission.guard';
export { permissionGuard } from './lib/guards/permission.guard';
