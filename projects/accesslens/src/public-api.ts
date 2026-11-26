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
} from './lib/validator/permission-validator';
export { validatePermissionConfiguration } from './lib/validator/permission-validator';

// Developer testing utilities
export { provideAccessLensTesting } from './lib/testing';

// Reactive in-memory permission store
export { PermissionStore } from './lib/store/permission-store';

// Primary reactive Angular service API
export { AccessLensService } from './lib/services/accesslens.service';

// Structural directive for template UI visibility
export { HasPermissionDirective } from './lib/directives/has-permission.directive';

// Functional route protection guard and configuration
export type { RoutePermissionConfig } from './lib/guards/permission.guard';
export { permissionGuard } from './lib/guards/permission.guard';
