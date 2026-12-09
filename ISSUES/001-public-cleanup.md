# ISSUE 001: Public Infra UI repository setup

**Status:** Resolved

## Description

Create a clean public version of the private landing-page application. The public repository must not expose private organization details, credentials, fixed endpoints, private addresses, or externally managed Docker networks.

## Scope

- [x] Copy only the service-directory application and its required build assets.
- [x] Remove private integrations, embedded credentials, fixed endpoints, and private deployment scripts.
- [x] Rename application state and storage keys for the Infra UI project.
- [x] Replace private preset data with generic local examples.
- [x] Add a self-contained Docker image, Nginx configuration, health check, and Compose file.
- [x] Add public environment configuration without secrets.
- [x] Rewrite and extend the README and architecture documentation.
- [x] Remove private documents, reports, screenshots, database scripts, and issue history.

## Technical decisions

- The public build remains a static React application and does not introduce a database or backend.
- Browser preferences and audit logs remain in LocalStorage.
- The deployment uses only the Compose project's default network; no external network is referenced.
- The checked-in `.env` contains non-sensitive deployment values only. No service-to-service secret is required by the current one-service architecture.
- The service is published on host port `6002` by default.

## Verification

- Production build succeeds.
- Unit tests pass.
- Container health endpoint returns a successful response.
- Repository scan finds no private domains, private addresses, embedded tokens, or external-network declarations.
