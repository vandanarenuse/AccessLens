# ADR-003: Package Identity, Licensing, and Pre-Release Repository Decisions

* **Status:** Approved & Implemented  
* **Date:** 2026-11-26  
* **Author:** AccessLens Engineering Team  
* **Deciders:** Project Owner, Architecture Committee  

---

## 1. Context and Problem Statement

As AccessLens prepares for public open-source distribution and npm registry publication, key package identity, licensing, and repository coordinates must be finalized without introducing speculative or unauthorized metadata.

All decisions regarding package naming, copyright ownership, and repository metadata have been explicitly confirmed by the project owner.

---

## 2. Decision State & Identity Record

### 2.1 Package Name & Scope
* **Current Identifier:** `accesslens` (unscoped)
* **Registry Verification:** Verification on npm confirms the unscoped name `accesslens` is currently available on `registry.npmjs.org`.
* **Decision:** Confirmed unscoped `accesslens` at version `0.1.0`.

### 2.2 License & Copyright Ownership
* **Declared License:** `MIT` (specified in `projects/accesslens/package.json` and root `LICENSE`).
* **Physical LICENSE File:** Created at workspace root `LICENSE` using standard MIT license text.
* **Copyright Holder:** `Copyright (c) 2026 Bluebenz Digitization`.
* **Decision:** Confirmed MIT license with copyright holder BBD.

### 2.3 Repository Metadata
* **Repository Coordinates:** `https://github.com/vandanarenuse/AccessLens`
* **Homepage:** `https://github.com/vandanarenuse/AccessLens`
* **Bugs URL:** `https://github.com/vandanarenuse/AccessLens/issues`
* **Decision:** Public GitHub repository created. Metadata updated in `projects/accesslens/package.json` and generated `dist/accesslens/package.json`.

### 2.4 Publication Status
* **Status:** Verified — Release Identity Complete (Ready for publishing; not yet published to npm or pushed to remote).
* **Invariant:** No irreversible release actions (`git push`, `npm publish`) executed during this step.

---

## 3. Decision Status

All pre-release identity decisions are fully confirmed and resolved:
1. **Copyright Holder Identification:** Resolved (`BBD`).
2. **Package Scope Finalization:** Resolved (unscoped `accesslens`).
3. **Repository Provisioning:** Resolved (`https://github.com/vandanarenuse/AccessLens`).
