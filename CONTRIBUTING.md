# Contributing to AccessLens

Thank you for contributing to AccessLens!

## Development Setup

```bash
npm install
```

### Common Workspace Commands

- Run library unit tests: `npx ng test accesslens --watch=false`
- Run demo unit tests: `npx ng test accesslens-demo --watch=false`
- Lint library and demo: `npx ng lint accesslens && npx ng lint accesslens-demo`
- Build library (production): `npx ng build accesslens --configuration production`
- Build demo (production): `npx ng build accesslens-demo --configuration production`

## Coding & Quality Expectations

- Maintain strict TypeScript (`strict: true`, zero `any` in production code).
- Keep authorization and data-masking behavior **fail-closed**.
- Preserve clean separation between the root `accesslens` package and `accesslens/masking`.
- Add or update unit tests for any behavioral change.
- Update relevant documentation (`projects/accesslens/README.md`, `docs/`) when public APIs change.

## Proposed CI Workflow (Not Yet Enabled)

If GitHub Actions CI is enabled later, recommended checks on pull requests to `master` are:

1. `npm ci`
2. `npx ng lint accesslens` and `npx ng lint accesslens-demo`
3. `npx ng test accesslens --watch=false` and `npx ng test accesslens-demo --watch=false`
4. `npx ng build accesslens --configuration production` and `npx ng build accesslens-demo --configuration production`
