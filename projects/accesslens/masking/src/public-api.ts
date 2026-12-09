/**
 * Public API Surface of accesslens/masking
 */

export type {
  BuiltInMaskStrategy,
  FieldAccessResult,
  FieldAccessRule,
  FieldDisplayState,
  FieldPermissionRequirement,
  HeldPermissionsInput,
  MaskStrategy,
} from './lib/masking-types';

export { evaluateFieldAccess } from './lib/field-access-evaluator';
export { AccessMaskPipe } from './lib/access-mask.pipe';
export { maskField } from './lib/mask-field';
