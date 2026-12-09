# Security Policy

## Scope of Client-Side Security

AccessLens provides **frontend UX controls** for UI visibility (`*hasPermission`), route navigation (`permissionGuard`), and presentation-level field masking (`accesslens/masking`).

- Client-side permission checks and data masking **do not replace backend authentication, authorization, or API response redaction**.
- Any sensitive data returned by an API over the network can still be inspected in browser developer tools.

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `0.5.x` | Yes |
| `< 0.5.0` | Upgrade to latest `0.5.x` |

## Reporting a Vulnerability

If you discover a security issue in AccessLens (for example, fail-closed bypass, prototype pollution, or sensitive data leakage in diagnostics):

1. **Do not** open a public issue with exploit details for sensitive vulnerabilities.
2. Report the issue privately to the repository maintainer via GitHub Security Advisories (`https://github.com/vandanarenuse/AccessLens/security/advisories/new`) or through the maintainer contact listed on the [npm package page](https://www.npmjs.com/package/accesslens).
3. Include a minimal reproduction, affected `accesslens` version, Angular version, and expected vs actual behavior.
