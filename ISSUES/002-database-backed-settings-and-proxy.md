# ISSUE 002: Database-backed settings and NPM Proxy Manager integration

**Status:** Complete
**Created:** 2026-12-09
**Author:** Infra UI coding assistant

## Description

Extend Infra UI from a browser-only application to an API-backed deployment that can persist application settings in PostgreSQL and connect to an NPM Proxy Manager instance without embedding private endpoints or credentials in the public repository.

## Requirements

- Add a database setup wizard with an explicit connection test.
- Initialize the `infraui` schema and its initial tables.
- Provision a dedicated PostgreSQL login role for the application.
- Store the application-role password encrypted and allow it to be revealed only after the database-admin password has been verified.
- Add settings for an NPM Proxy Manager address and API token; encrypt the token at rest and never return it to the browser.
- Test the NPM Proxy Manager connection through the server-side API.
- Restore NPM proxy-host discovery using the saved integration settings.
- Persist application settings in PostgreSQL and retain browser LocalStorage as an offline cache.
- Keep PostgreSQL private to the Compose project network.
- Do not add credentials, private IP addresses, domain names, or external Docker networks to the repository.

## Technical plan

- Add an Express API and PostgreSQL client to the production image.
- Add an internal `postgres` service with a persistent volume and health check.
- Implement setup, settings, integration, and health routes under `/api`.
- Use AES-256-GCM for secret encryption and scrypt for database-admin password verification.
- Issue a short-lived, HttpOnly admin session after successful admin verification so proxy-host discovery does not expose credentials to the browser bundle.
- Use the restricted application role for normal settings and integration operations.

## Verification

- [x] Unit-test encryption, password verification, validation, and frontend API helpers.
- [x] Run the Vitest and Node test suites.
- [x] Run the production build.
- [x] Deploy through Arcane's GitOps API.
- [x] Exercise setup test, initialization, admin verification, and application-password reveal through the deployed API.
- [x] Verify settings persistence and that PostgreSQL is not published to the host.

## Notes

- The setup endpoint is idempotent and rotates the application-role password when initialization is repeated.
- The application-role password is never returned by a normal settings or status request.
- NPM proxy addresses remain user-configured and are not committed to source control.
- The production lockfile is generated with npm `10.9.9` to match the npm version in the `node:22-alpine` build image.
- Container health checks use the IPv4 loopback literal to avoid IPv4/IPv6 resolution differences.
- Deployment secrets are injected through the Arcane GitOps sync's `envContent`; `.env` is ignored by Git and the Docker build context.
- The deployed stack was validated through Arcane's API: both services are running, PostgreSQL has no published host port, database setup and settings persistence succeeded, and the encrypted NPM integration passed its server-side connection test.
