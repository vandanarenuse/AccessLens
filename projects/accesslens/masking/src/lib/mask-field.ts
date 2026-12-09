import { computed, inject, Signal } from '@angular/core';
import { PermissionStore } from 'accesslens';
import { evaluateFieldAccess } from './field-access-evaluator';
import type { FieldAccessResult, FieldAccessRule } from './masking-types';

/**
 * Creates a reactive `Signal<FieldAccessResult>` bound to the active `PermissionStore`
 * and central `evaluateFieldAccess` evaluator.
 *
 * Must be called within an Angular injection context (such as a component field initializer
 * or `TestBed.runInInjectionContext`). Requires no manual subscription cleanup.
 *
 * @param value Static field value or reactive getter/Signal returning the field value.
 * @param rule Field access and masking rule.
 * @param context Optional static context or reactive getter/Signal for `when(context)`.
 * @returns Read-only `Signal<FieldAccessResult>` updating on permission, role, or value changes.
 */
export function maskField<TContext = unknown, TValue = unknown>(
  value: TValue | (() => TValue),
  rule: FieldAccessRule<TContext, TValue> | null | undefined,
  context?: TContext | (() => TContext)
): Signal<FieldAccessResult> {
  const store = inject(PermissionStore);

  return computed(() => {
    const resolvedValue =
      typeof value === 'function' ? (value as () => TValue)() : value;
    const resolvedContext =
      typeof context === 'function' ? (context as () => TContext)() : context;

    return evaluateFieldAccess(
      store.permissions(),
      resolvedValue,
      rule,
      resolvedContext
    );
  });
}
