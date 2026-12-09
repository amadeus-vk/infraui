# Infra UI

Infra UI is a clean, local-first dashboard for organizing links to infrastructure services. It provides service groups, drag-and-drop layout editing, searchable cards, reusable presets, browser-local preferences, and a lightweight audit log.

The application is a static React single-page app. It does not require a database, contains no credential manager, and makes no API calls to third-party services.

## Features

- **Service directory** — Create, rename, hide, and delete groups; add, edit, move, or remove service links.
- **Multiple layouts** — Switch between bundled examples, save named presets in the browser, and import/export JSON layouts.
- **Search and views** — Filter services and switch between normal, compact, and minimal card layouts.
- **Local preferences** — Set a display name, optional email, a local avatar, accent theme, and visible navigation sections.
- **Local audit trail** — Record and export actions from the current browser. No audit data is sent to a server.
- **Container-ready** — Multi-stage Docker build, Nginx static hosting, health check, and Compose configuration.

## Technology

- React 18 and Vite
- Tailwind CSS 3
- Lucide React icons
- Vitest and jsdom
- Nginx for the production image
- Docker Compose for deployment

## Quick start

### Prerequisites

- Node.js 22 or later for local development
- npm 10 or later
- Docker with Compose v2 for container deployment

### Local development

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`.

### Tests and production build

```bash
npm test
npm run build
npm run preview
```

The production build is written to `dist/`.

### Docker Compose

```bash
docker compose up --build
```

The application is then available at `http://localhost:6002`. The Compose file reads its runtime settings from `.env`; the checked-in values are non-sensitive.

To use different values, copy the example file and edit it:

```bash
cp .env.example .env
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `INFRAUI_PORT` | `6002` | Host port published by Compose |
| `INFRAUI_CONTAINER_NAME` | `infraui` | Container name |
| `INFRAUI_GIT_COMMIT` | `local` | Commit label embedded in the build |
| `INFRAUI_BUILD_DATE` | `unknown` | Build timestamp label embedded in the build |

Infra UI is one stateless service and has no service-to-service communication, so there is no application secret to generate. If a downstream integration is added later, inject its secret through the deployment platform rather than committing it to this repository or exposing it in the browser bundle.

## Health check

The container exposes `GET /healthz`. It returns `200` with a plain-text `ok` response when Nginx is ready to serve requests.

```bash
curl http://localhost:6002/healthz
```

## Data and security model

- Service layouts, saved presets, profile details, and audit entries are stored in the browser's LocalStorage.
- Clearing site data removes all application state.
- Imported and exported preset files are plain JSON and should be reviewed before sharing.
- The production container contains no credentials, private endpoints, or proxy configuration.
- Nginx adds basic browser hardening headers and serves immutable caching for hashed assets.

## Project structure

```text
infraui/
├── docs/
│   └── architecture.md       # Runtime and application design
├── ISSUES/
│   └── 001-public-cleanup.md # Setup and cleanup paper trail
├── public/
│   └── presets/              # Bundled example layouts
├── scripts/                  # Local development helpers
├── src/
│   ├── components/           # Reusable service-directory UI
│   ├── pages/                # Dashboard, profile, logs, and settings
│   └── utils/                # Local persistence and preset helpers
├── compose.yaml
├── Dockerfile
├── nginx.conf
└── package.json
```

## Documentation

- [System architecture](docs/architecture.md)
- [Cleanup and setup issue](ISSUES/001-public-cleanup.md)

## License

No license has been declared in the source project. Add a license before publishing or distributing the project as an independently licensed work.
