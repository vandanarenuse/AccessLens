# AccessLens `v0.5.0` (RC2) — Cross-Version Consumer Verification

**Date:** December 9, 2026  
**Verified Artifact:** `C:\Users\Vandana.Renuse\AppData\Local\Temp\accesslens-v0.5.0-rc2\accesslens-0.5.0.tgz`  
**File Size:** `64,089` bytes (`64.1 kB` packed / `273.3 kB` unpacked, `9` files)  
**SHA-256:** `623B30686F242E33B5CDAC8343E4F0B0A3414F91390CD3AF6B08FC81E5A6EB1A`  
**npm `shasum`:** `5eeed04247aaf8227bb4352b180437e990adbd70`  

---

## 1. Consumer Matrix & Toolchain Versions

All three consumers are isolated Angular applications in `C:\Users\Vandana.Renuse\AppData\Local\Temp\accesslens-masking-verify\` (`ng20-consumer`, `ng21-consumer`, `ng22-consumer`) with `accesslens` installed directly from the local RC2 tarball (`npm install --offline <rc2-tarball>`).

| Consumer | Angular Core | Angular CLI | TypeScript | Node.js | Test Runner | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Consumer 20** | `20.3.36` | `20.3.43` | `5.9.3` | `22.22.3` | Karma `6.4.4` (Chrome `158.0.0.0`, Jasmine) | **Verified** |
| **Consumer 21** | `21.2.27` | `21.2.32` | `5.9.3` | `22.22.3` | Vitest `4.0.8` | **Verified** |
| **Consumer 22** | `22.3.2` | `22.3.0` | `6.0.3` | `22.22.3` | Vitest `5.1.2` | **Verified** |

---

## 2. Verification Results by Consumer

### A. Installation & Dependency Resolution
- **Consumer 20:** `npm.cmd install --offline` -> exit `0`; `npm.cmd ls accesslens` -> `accesslens@0.5.0`. Zero peer dependency warnings or errors.
- **Consumer 21:** `npm.cmd install --offline` -> exit `0`; `npm.cmd ls accesslens` -> `accesslens@0.5.0`. Zero peer dependency warnings or errors.
- **Consumer 22:** `npm.cmd install --offline` -> exit `0`; `npm.cmd ls accesslens` -> `accesslens@0.5.0`. Zero peer dependency warnings or errors.

### B. Public API & `accesslens/masking` Compilation
Each consumer compiles both a production root component (`app.ts`) and test suite (`app.spec.ts`) importing directly from `'accesslens'` and `'accesslens/masking'`:
- **Root `accesslens`:** `provideAccessLens`, `AccessLensService` (strongly typed `has`, `check`, `checkResult`, `checkImmediate`, `simulate`, runtime `grant`/`revoke`/`setRoles`/`grantRole`), `PermissionStore`, `HasPermissionDirective`, `permissionGuard`, `evaluatePermissionCheck`, `validatePermissionConfiguration`, `validateRolePermissionMap`, `provideAccessLensTesting`, `AccessLensTestingConfig` (`initialRoles`), `createAccessLensTestHarness`.
- **Secondary `accesslens/masking`:** `evaluateFieldAccess`, `AccessMaskPipe`, `maskField`, `BuiltInMaskStrategy`, `FieldAccessResult`, `FieldAccessRule`, `FieldDisplayState`, `FieldPermissionRequirement`, `HeldPermissionsInput`, `MaskStrategy` (including custom `(value) => string` strategy).

### C. Unit Tests (`ng test --watch=false`) and Production Builds (`ng build --configuration production`)

| Consumer | Production Build (`ng build --configuration production`) | Unit Tests (`ng test --watch=false`) | Notes / Warnings |
| :--- | :--- | :--- | :--- |
| **Consumer 20** | **Passed** (`exit 0`, initial `234.49 kB` / `65.42 kB` transfer, `8.367s`) | **Passed** (`exit 0`, `6/6` tests in Karma/Chrome) | First run flagged `expect(() => ...).toThrow(TypeError)` because Jasmine requires `toThrowError(TypeError)`; after updating only that Jasmine matcher in the consumer spec, `6/6` passed. `NG0914` info warning logged because Angular 20 testbed includes `zone.js` alongside `provideZonelessChangeDetection()` in the zoneless test case. |
| **Consumer 21** | **Passed** (`exit 0`, initial `201.26 kB` / `54.46 kB` transfer, `7.731s`) | **Passed** (`exit 0`, `6/6` tests in Vitest `4.0.8`) | Clean build and test pass, zero errors. |
| **Consumer 22** | **Passed** (`exit 0`, initial `205.90 kB` / `55.80 kB` transfer, `4.849s`) | **Passed** (`exit 0`, `6/6` tests in Vitest `5.1.2`) | Clean build and test pass with TypeScript `6.0.3`, zero errors. |

---

## 3. Final Compatibility Conclusion

- **Angular 20 (`20.3.36`):** **Verified**
- **Angular 21 (`21.2.27`):** **Verified**
- **Angular 22 (`22.3.2`):** **Verified**

The exact `accesslens@0.5.0` RC2 tarball (`SHA-256: 623B30686F242E33B5CDAC8343E4F0B0A3414F91390CD3AF6B08FC81E5A6EB1A`) installs cleanly, satisfies peer dependencies, compiles all root `accesslens` and `accesslens/masking` public APIs and TypeScript declarations, builds production bundles, and passes all `6/6` focused consumer tests across Angular 20, 21, and 22.
