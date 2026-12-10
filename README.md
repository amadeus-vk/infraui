# Infra UI

Infra UI is a browser-based control surface for infrastructure services. It combines a React single-page application with a small Node.js API and PostgreSQL-backed settings storage.

The repository is intentionally generic: it contains no private hosts, domains, credentials, or external Docker-network requirements. Every environment-specific value is supplied through environment variables or entered in the application setup wizard.

## Features

- **Database setup wizard** — tests the PostgreSQL admin connection, creates the initial schema and tables, and provisions a restricted application role.
- **Protected password reveal** — the application-role password is encrypted at rest and can only be revealed after the database-admin password is verified.
- **NPM Proxy Manager integration** — stores the proxy-manager address and API token encrypted in PostgreSQL and discovers published proxy hosts.
- **Persistent user settings** — profile, appearance, navigation, and logging preferences are stored in PostgreSQL and cached in the browser for resilience.
- **Service dashboard** — groups services, supports presets, shared groups, search, filtering, and discovery of proxy hosts.
- **Audit logging** — actions can be recorded, filtered, cleared, and exported as JSON.
- **Responsive UI** — desktop and mobile layouts, collapsible sidebar, theme presets, and accessible dialogs.

## Technology

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, Tailwind CSS 3, Lucide React |
| API | Node.js 22, Express 4 |
| Database | PostgreSQL 16 (`pg` driver) |
| Container | Multi-stage Docker image, Docker Compose |

## Quick start

### Prerequisites

- Docker with Compose v2
- Node.js 22 and npm 10 for local development

### Docker Compose

```bash
cp .env.example .env
```

Generate the two required secrets and replace the placeholders in `.env`:

```bash
sed -i "s|^INFRAUI_DB_ADMIN_PASSWORD=.*|INFRAUI_DB_ADMIN_PASSWORD=$(openssl rand -base64 32)|" .env
sed -i "s|^INFRAUI_SECRET_KEY=.*|INFRAUI_SECRET_KEY=$(openssl rand -hex 32)|" .env
```

Then start the stack:

```bash
docker compose up --build -d
```

The application is available at `http://localhost:6002`.

> The repository does not publish a database port. PostgreSQL is reachable only on the Compose network. For Arcane or another deployment platform, configure the same variables as deployment secrets instead of committing a `.env` file.

### Local development

```bash
npm ci
cp .env.example .env
npm run dev
```

The Vite development server runs on port `3000`. The Express API and PostgreSQL must also be available if the database-backed features are needed.

## First-run setup

1. Open **Settings → Database Setup Wizard**.
2. Enter the PostgreSQL host, port, database name, admin user, and admin password.
3. Select **Test connection**. The server performs the connection test; the browser never receives the database password.
4. Select **Initialize tables and application user**. This creates:
   - the `infraui` schema;
   - `application_settings`, `application_users`, `integration_settings`, `setup_metadata`, and `action_logs` tables;
   - a restricted `infraui_app` role with only the required grants.
5. If the application password is needed, enter and verify the DB-admin password in the **Reveal application password** panel.
6. Open **Settings → NPM Proxy Manager**, enter the proxy-manager address and API token, verify the admin password, test the connection, and save.

The application-role password and the proxy API token are encrypted with AES-256-GCM before they are written to PostgreSQL. Plaintext values are never returned by the read APIs.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `INFRAUI_PORT` | No | Published host port; defaults to `6002` |
| `INFRAUI_CONTAINER_NAME` | No | Container name; defaults to `infra-ui` |
| `INFRAUI_GIT_COMMIT` | No | Commit identifier embedded in the frontend build |
| `INFRAUI_BUILD_DATE` | No | Build timestamp embedded in the frontend build |
| `INFRAUI_DB_HOST` | No | PostgreSQL host; defaults to `postgres` |
| `INFRAUI_DB_PORT` | No | PostgreSQL port; defaults to `5432` |
| `INFRAUI_DB_NAME` | No | PostgreSQL database; defaults to `infraui` |
| `INFRAUI_DB_ADMIN_USER` | No | Admin role used by the setup wizard; defaults to `postgres` |
| `INFRAUI_DB_ADMIN_PASSWORD` | **Yes** | Database-admin password; deployment secret |
| `INFRAUI_DB_APP_USER` | No | Default application role; defaults to `infraui_app` |
| `INFRAUI_DB_SSL` | No | Enables PostgreSQL TLS; defaults to `false` |
| `INFRAUI_SECRET_KEY` | **Yes** | 32-byte key (hex or base64) used for encryption and session signing |
| `INFRAUI_ADMIN_SESSION_MINUTES` | No | Admin session lifetime; defaults to `15` |
| `INFRAUI_TRUST_PROXY` | No | Number of trusted reverse-proxy hops; disabled by default |
| `INFRAUI_COOKIE_SECURE` | No | Sets the `Secure` flag on the admin cookie; enable when served over HTTPS |

## Security model

- The setup wizard requires database-admin credentials only to initialize the schema and provision the restricted application role.
- The application role is used for normal settings and integration queries.
- The app-role password and NPM API token are encrypted at rest with AES-256-GCM.
- Admin verification uses a salted scrypt verifier; it never stores the admin password.
- Verified admin sessions are short-lived, signed, HttpOnly, SameSite=Strict cookies.
- Proxy credentials are used only by the server and are never returned to the browser.
- The application rejects proxy-manager URLs with embedded credentials and unsupported protocols.
- No secret is committed to this repository; `.env` is ignored by Git.

## Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production frontend into `dist/` |
| `npm run preview` | Preview the production frontend build |
| `npm test` | Run the Vitest browser-side test suite |
| `npm run test:server` | Run the Node.js API/security test suite |
| `npm run test:all` | Run both test suites |
| `npm start` | Start the Express API and serve the built frontend |

## Project structure

```text
.
├── server/                 Express API, database access, security helpers
│   ├── sql/                Initial PostgreSQL schema
│   └── test/               Node.js API/security tests
├── src/
│   ├── components/         Reusable UI components and setup wizard
│   ├── pages/              Application pages
│   └── utils/              API client, settings, presets, logging helpers
├── public/presets/         Generic bundled service presets
├── tests/                  Vitest tests
├── docs/architecture.md    Architecture and data-flow documentation
├── ISSUES/                 Implementation paper trail
├── Dockerfile
└── docker-compose.yml
```

## Documentation

- [Architecture](docs/architecture.md)
- [Public repository cleanup](ISSUES/001-public-cleanup.md)
- [Database-backed settings and proxy integration](ISSUES/002-database-backed-settings-and-proxy.md)
