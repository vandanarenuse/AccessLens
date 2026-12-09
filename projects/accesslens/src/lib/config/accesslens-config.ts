import {
  EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  isDevMode,
  makeEnvironmentProviders,
} from '@angular/core';
import {
  EvaluationReasonCode,
  EvaluationResult,
  PermissionStrategy,
} from '../types/permission-types';
import { RolePermissionMap } from '../validator/permission-validator';

/**
 * Source boundary where an authorization denial occurred.
 */
export type AccessDeniedDiagnosticSource = 'directive' | 'guard' | 'service';

/**
 * Safe, non-sensitive diagnostic metadata emitted when an authorization check is denied.
 *
 * Intentionally excludes permission tokens, user identifiers, route URLs, roles, claims,
 * and personal data to prevent accidental sensitive information exposure in logs or telemetry.
 */
export interface AccessDeniedDiagnosticEvent {
  readonly source: AccessDeniedDiagnosticSource;
  readonly reasonCode: EvaluationReasonCode;
  readonly strategy: PermissionStrategy;
  readonly missingCount: number;
  readonly matchedCount: number;
}

/**
 * Global configuration options for AccessLens diagnostics and telemetry.
 */
export interface AccessLensConfig {
  /**
   * Enables safe console warnings for denied checks when Angular is running in development mode.
   * Defaults to `false`.
   */
  readonly enableDevLogging?: boolean;

  /**
   * Optional application callback invoked when an authorization check is denied at an
   * enforcement boundary (directive, route guard, or `checkImmediate`).
   * Exceptions thrown by this callback are caught and isolated safely.
   */
  readonly onAccessDenied?: (event: AccessDeniedDiagnosticEvent) => void;

  /**
   * Optional static role-to-permission mapping used for runtime role resolution
   * (`setRoles`, `grantRole`, `revokeRole`). Invalid role maps fail closed (zero permissions).
   */
  readonly roleMap?: RolePermissionMap;
}

/**
 * Injection token providing AccessLens configuration.
 * Defaults to `{ enableDevLogging: false }` when no provider is registered.
 */
export const ACCESS_LENS_CONFIG = new InjectionToken<AccessLensConfig>('ACCESS_LENS_CONFIG', {
  providedIn: 'root',
  factory: () => Object.freeze({ enableDevLogging: false }),
});

/**
 * Internal token allowing isolated dev-mode overrides in unit tests without mutating
 * global Angular runtime state. Not exported in the public API.
 */
export const ACCESS_LENS_DEV_MODE = new InjectionToken<() => boolean>('ACCESS_LENS_DEV_MODE', {
  providedIn: 'root',
  factory: () => isDevMode,
});

/**
 * Registers AccessLens global configuration at the application environment level.
 *
 * @param config Optional configuration settings.
 * @returns Angular `EnvironmentProviders` for `ApplicationConfig.providers`.
 */
export function provideAccessLens(config: AccessLensConfig = {}): EnvironmentProviders {
  const safeConfig: AccessLensConfig = Object.freeze({
    enableDevLogging: config.enableDevLogging ?? false,
    ...(config.onAccessDenied !== undefined ? { onAccessDenied: config.onAccessDenied } : {}),
    ...(config.roleMap !== undefined ? { roleMap: config.roleMap } : {}),
  });

  return makeEnvironmentProviders([
    {
      provide: ACCESS_LENS_CONFIG,
      useValue: safeConfig,
    },
  ]);
}

/**
 * Internal centralized diagnostic reporter. Not exported in the public API.
 */
@Injectable({
  providedIn: 'root',
})
export class AccessLensDiagnostics {
  private readonly config = inject(ACCESS_LENS_CONFIG);
  private readonly checkDevMode = inject(ACCESS_LENS_DEV_MODE);

  /**
   * Emits safe denial diagnostics when `result.granted` is `false`.
   * Never throws and never alters authorization decisions.
   */
  public reportDenial(
    source: AccessDeniedDiagnosticSource,
    result: EvaluationResult
  ): void {
    if (result.granted) {
      return;
    }

    const event: AccessDeniedDiagnosticEvent = Object.freeze({
      source,
      reasonCode: result.reasonCode,
      strategy: result.strategy,
      missingCount: result.missing.length,
      matchedCount: result.matched.length,
    });

    if (this.config.enableDevLogging === true && this.safeIsDevMode()) {
      console.warn(
        `[AccessLens] Access denied (${event.source}): reasonCode=${event.reasonCode}, strategy=${event.strategy}, missingCount=${event.missingCount}, matchedCount=${event.matchedCount}`
      );
    }

    if (typeof this.config.onAccessDenied === 'function') {
      try {
        this.config.onAccessDenied(event);
      } catch {
        // Isolate callback exceptions so diagnostics never disrupt directives, guards, or services,
        // and avoid logging error objects that might contain sensitive caller state.
      }
    }
  }

  private safeIsDevMode(): boolean {
    try {
      return this.checkDevMode() === true;
    } catch {
      return false;
    }
  }
}
