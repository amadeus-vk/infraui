# Infra UI Architecture

## Purpose

Infra UI is a single public repository that packages:

1. a React single-page application for browsing infrastructure services and managing user preferences;
2. an Express API for database setup, settings persistence, and NPM Proxy Manager integration;
3. a PostgreSQL 16 database service used by the API.

The repository is deployment-agnostic. It does not contain private hosts, domains, credentials, or external Docker-network requirements.

## Runtime topology

```text
Browser
  │  HTTPS / HTTP (same origin)
  ▼
Express API (Node.js)
  ├─ serves the compiled React application
  ├─ serves /api/setup/*, /api/settings, /api/integrations/*
  ├─ owns encryption and admin-session verification
  ├─ uses the admin pool only for setup and admin verification
  ├─ uses the restricted application pool for normal data access
  └─ calls the user-configured NPM Proxy Manager API
          │
          ▼
      PostgreSQL 16
      ├─ infraui schema
      ├─ application_settings
      ├─ application_users
      ├─ integration_settings
      ├─ setup_metadata
      └─ action_logs
```

The Compose project exposes only the application port (`6002` by default). PostgreSQL has no published host port and is reachable only from the application container over the project-scoped Compose network.

## Repository layout

| Path | Responsibility |
| --- | --- |
| `server/index.js` | Express routes, middleware, static serving, rate limits, session cookies |
| `server/config.js` | Environment-backed configuration and initial table list |
| `server/database.js` | PostgreSQL pools, schema initialization, role provisioning, settings and integration persistence |
| `server/security.js` | Input validation, AES-256-GCM encryption, scrypt verifier, signed session tokens, settings sanitization |
| `server/npmProxy.js` | NPM Proxy Manager API client and browser-safe response shaping |
| `server/sql/001-initial-schema.sql` | Idempotent initial schema and seed row |
| `src/utils/apiClient.js` | Typed wrapper around the JSON API envelope |
| `src/components/DatabaseSetupWizard.jsx` | Database test, initialization, and protected password-reveal UI |
| `src/components/NpmProxySettings.jsx` | Proxy address/token configuration, test, and save UI |
| `src/utils/proxyFetcher.js` | Converts proxy hosts into dashboard service groups |
| `src/utils/userSettingsManager.js` | Browser cache and LocalStorage fallback for user settings |

## Frontend routing

`src/App.jsx` uses a lightweight tab router. The active tab is stored in the hash fragment so refreshes and browser history behave predictably.

Available tabs are declared in `src/components/Sidebar.jsx` as `NAV_ITEMS` and can be hidden from the navigation through the persisted `navigation` settings.

The frontend loads settings in two stages:

1. immediately from the browser cache (`infraui_user_settings_v1`);
2. asynchronously from PostgreSQL when the setup status reports that the database is configured.

Database settings overwrite the browser cache with the server copy. If the API is unavailable, the application remains usable with the last cached settings.

## API contract

All JSON endpoints use one of these envelopes:

```json
{ "success": true, "data": {} }
```

```json
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human-readable message" } }
```

### Health and setup

| Method | Route | Authentication | Purpose |
| --- | --- | --- | --- |
| `GET` | `/healthz` | None | Container health endpoint |
| `GET` | `/api/health` | None | API/database status summary |
| `GET` | `/api/setup/status` | None | Wizard status and non-secret defaults |
| `POST` | `/api/setup/test` | None (rate-limited) | Test admin database connection |
| `POST` | `/api/setup/initialize` | None (rate-limited) | Create schema, tables, and app role |
| `POST` | `/api/setup/reveal` | Admin password | Decrypt and return the application-role password |
| `POST` | `/api/auth/admin/verify` | Admin password | Issue a short-lived admin session |
| `POST` | `/api/auth/admin/logout` | Admin session | Revoke the browser admin session |

### Settings and integrations

| Method | Route | Authentication | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/settings` | None | Read sanitized user settings |
| `PUT` | `/api/settings` | None | Replace sanitized user settings |
| `GET` | `/api/integrations/npm-proxy` | None | Read proxy address and masked-token state |
| `PUT` | `/api/integrations/npm-proxy` | Admin session | Save proxy address and optional token |
| `POST` | `/api/integrations/npm-proxy/test` | Admin session | Test the proxy-manager connection |
| `GET` | `/api/integrations/npm-proxy/hosts` | Admin session | Return browser-safe proxy hosts |

The read integration endpoint never returns the API token. A blank token on save means “keep the stored token.”

## Database design

The initial schema is defined in `server/sql/001-initial-schema.sql` and is idempotent.

### `application_settings`

Stores one sanitized settings document. The seeded row uses `id = 1`.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | integer | Primary key |
| `settings` | JSONB | Sanitized profile, appearance, and navigation values |
| `updated_at` | timestamptz | Automatic update timestamp |

### `application_users`

Stores application-level user records. It is intentionally separate from PostgreSQL roles so the application can evolve its own user model without changing database authentication.

### `integration_settings`

Stores integration endpoints and encrypted secrets.

| Column | Type | Notes |
| --- | --- | --- |
| `service_name` | text | Unique integration key, e.g. `npm-proxy` |
| `address` | text | User-supplied proxy-manager base URL |
| `secret_ciphertext` | text | AES-256-GCM ciphertext |
| `secret_iv` | text | 96-bit initialization vector |
| `secret_auth_tag` | text | GCM authentication tag |
| `configuration` | JSONB | Non-secret integration metadata |

### `setup_metadata`

Stores setup state, including the encrypted application-role password and the scrypt verifier for the database-admin password. The plaintext admin password is never stored.

### `action_logs`

Stores audit events for database-backed audit logging.

## Database setup flow

```text
Browser                    Express API                  PostgreSQL
   │ POST /api/setup/test       │                           │
   ├────────────────────────────>│ admin pool connection     │
   │                            ├──────────────────────────>│
   │                            │<────── version/database ──┤
   │<──── success/failure ──────┤                           │
   │                            │                           │
   │ POST /api/setup/initialize  │                           │
   ├────────────────────────────>│ create/alter app role     │
   │                            ├──────────────────────────>│
   │                            │ run initial schema        │
   │                            ├──────────────────────────>│
   │                            │ grant app-role privileges │
   │                            ├──────────────────────────>│
   │                            │ store encrypted metadata  │
   │                            ├──────────────────────────>│
   │<──── initialized ──────────┤                           │
```

The setup endpoint is idempotent: running it again updates the application role and re-applies grants rather than duplicating schema objects.

## Roles and least privilege

Two PostgreSQL connection identities are used:

- **Admin pool** — configured through `INFRAUI_DB_ADMIN_USER` and `INFRAUI_DB_ADMIN_PASSWORD`. It is used to test the connection, create the schema and role, store setup metadata, and verify the admin password.
- **Application pool** — the role created by the wizard. It receives `CONNECT` on the database, `USAGE` on the `infraui` schema, and `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on the application data tables. It does not receive schema-creation or role-management privileges.

The application-role password is generated automatically when the wizard field is blank. The user may provide one instead, subject to a minimum length of 16 characters.

## Secret handling

### Application-role password

1. The wizard sends the requested or generated password over the same-origin API.
2. The server encrypts it with AES-256-GCM using `INFRAUI_SECRET_KEY`.
3. The encrypted value is stored in `setup_metadata`.
4. The read-status API returns only the role name and setup state.
5. The reveal API requires the database-admin password, verifies its salted scrypt verifier, and only then decrypts and returns the application password.

### NPM Proxy Manager API token

1. The browser sends the address and token only to the same-origin API.
2. The server encrypts the token with AES-256-GCM.
3. Only the address and a masked token are returned by read APIs.
4. Test and host-discovery requests require a verified admin session and execute on the server.
5. The browser receives only sanitized host metadata.

### Admin session

A successful admin verification returns a signed session token in an HttpOnly, SameSite=Strict cookie. The token contains only an expiry timestamp and an HMAC-SHA256 signature. It is intentionally not persisted as a bearer token in browser storage.

The session lifetime defaults to 15 minutes and is controlled by `INFRAUI_ADMIN_SESSION_MINUTES`.

## Rate limiting

The API applies in-memory limits to the most sensitive unauthenticated endpoints:

- setup test and initialization: 20 requests per 10 minutes;
- admin verification and password reveal: 30 requests per 10 minutes.

The limits are per API process. A multi-replica deployment should use a shared rate-limit store.

## Container build

`Dockerfile` uses two stages:

1. **Builder** — installs all dependencies with `npm ci`, injects commit/build metadata, and runs `npm run build`.
2. **Runtime** — installs production dependencies only, copies `dist/` and `server/`, and starts `node server/index.js` as the unprivileged `node` user.

The runtime container exposes port `3000`. Compose publishes that port on host port `6002`.

The lockfile is generated with npm `10.9.9`, matching the npm version in the `node:22-alpine` builder image. This keeps `npm ci` reproducible inside Docker.

## Health checks

Both the Dockerfile and Compose health check use `http://127.0.0.1:3000/healthz`. The IPv4 loopback literal is intentional: it avoids IPv4/IPv6 resolution differences between the runtime and health-check clients.

## Security headers and CSP

The API adds the following headers to HTML and JSON responses:

- `Content-Security-Policy`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`

The CSP permits only same-origin scripts, styles, images, connections, and API requests. Inline styles are allowed because the UI uses Tailwind-generated inline style values for a small number of dynamic visual properties.

## LocalStorage keys

The browser cache uses versioned, application-specific keys:

| Key | Contents |
| --- | --- |
| `infraui_user_settings_v1` | Profile, appearance, and navigation settings |
| `infraui_internal_services_config_v1` | Service groups and dashboard configuration |
| `infraui_internal_services_presets_v1` | Preset metadata |
| `infraui_action_logs_v1` | Browser audit-log cache |

No credential is written to LocalStorage.

## Deployment notes

- Set `INFRAUI_DB_ADMIN_PASSWORD` and `INFRAUI_SECRET_KEY` as deployment secrets.
- Do not commit `.env`; it is ignored by Git and Docker build context.
- Do not publish the PostgreSQL port.
- Use the project-scoped Compose network only; no `external:` network is required.
- Keep `INFRAUI_SECRET_KEY` stable across restarts, otherwise encrypted values cannot be decrypted.
- Back up the PostgreSQL volume if encrypted settings and audit records must survive data loss.
