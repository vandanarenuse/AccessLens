import { inject, Pipe, PipeTransform } from '@angular/core';
import { PermissionStore } from 'accesslens';
import { evaluateFieldAccess } from './field-access-evaluator';
import type { FieldAccessRule } from './masking-types';

/**
 * Standalone reactive pipe that resolves a field's display text according to held
 * permissions and the provided `FieldAccessRule`.
 *
 * Uses `pure: false` so template expressions re-evaluate reactively in both Zone-based
 * and Zoneless Angular when `PermissionStore.permissions()` changes without pipe input
 * references changing.
 *
 * SECURITY NOTICE:
 * Frontend data masking is strictly a UI/UX presentation control and NOT a security boundary.
 * Bind only the pipe's plain-text output; never bind unmasked values in `[title]` or ARIA attributes.
 */
@Pipe({
  name: 'accessMask',
  standalone: true,
  pure: false,
})
export class AccessMaskPipe implements PipeTransform {
  private readonly store = inject(PermissionStore);

  public transform<TContext = unknown, TValue = unknown>(
    value: TValue,
    rule: FieldAccessRule<TContext, TValue> | null | undefined,
    context?: TContext
  ): string {
    return evaluateFieldAccess(this.store.permissions(), value, rule, context).displayValue;
  }
}
