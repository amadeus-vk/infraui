# System Architecture — Infra UI

## Overview

Infra UI is a static, local-first service directory. A React single-page application compiles to browser assets, Nginx serves those assets, and Docker Compose publishes the container on a configurable host port.

The public architecture deliberately excludes databases, credential storage, private API integrations, fixed service endpoints, and externally declared Docker networks. All user configuration stays in the browser unless a user explicitly exports a preset.

## Runtime topology

```text
Browser
  │ HTTP
  ▼
Host port (default 6002)
  │
  ▼
Docker container: infraui
  ├── Nginx: static assets and /healthz
  └── React application: browser-local state
```

The Compose project creates only its default project-scoped network. It does not attach to an external Docker network.

## Application structure

```text
src/
├── App.jsx                    # Application shell and active-view routing
├── components/
│   ├── AddGroupModal.jsx      # Create service groups
│   ├── AddServiceModal.jsx    # Create or edit service links
│   ├── AutoScrollText.jsx     # Accessible overflow handling for long labels
│   ├── Header.jsx             # Product header and local profile summary
│   ├── PresetManagerModal.jsx # Named preset library
│   ├── PresetToolbar.jsx      # Search, view modes, import, and export
│   ├── ServiceCard.jsx        # Individual service tile
│   ├── ServiceGroup.jsx       # Group controls and drag-and-drop target
│   ├── Sidebar.jsx            # Configurable navigation
│   └── ToastNotification.jsx  # Non-blocking user feedback
├── pages/
│   ├── AboutUsPage.jsx        # Generic project information
│   ├── InternalServicesPage.jsx # Service-directory orchestration
│   ├── LoggingAuditingPage.jsx # Local audit-log viewer
│   ├── ProfilePage.jsx        # Local profile summary
│   └── SettingsPage.jsx       # Profile, theme, navigation, and logging settings
└── utils/
    ├── loggingManager.js      # Browser-local audit-log persistence
    ├── presetManager.js       # Layout persistence and import/export
    └── userSettingsManager.js # Profile and appearance persistence
```

## View model

`App.jsx` owns the active view and loaded user settings. Pages receive the settings object as a prop and do not communicate through a global state library.

The sidebar derives its visible items from `settings.navigation`. The active view is kept in React state for the current page session and is not persisted.

## Service-directory flow

1. `InternalServicesPage` loads the current layout from `presetManager`.
2. `presetManager` reads the layout from LocalStorage or falls back to the bundled default preset.
3. User actions update the in-memory layout and write it back to LocalStorage.
4. Drag-and-drop moves a service between groups by removing it from the source and appending it to the target.
5. Export writes the current layout as JSON; import validates that the document contains a `groups` array.
6. Named presets are independent snapshots stored under their own LocalStorage key.

The preset format is intentionally simple:

```json
{
  "id": "example",
  "name": "Example layout",
  "groups": [
    {
      "id": "group-core",
      "title": "Core",
      "description": "Core services",
      "hidden": false,
      "services": [
        {
          "id": "service-one",
          "name": "Service",
          "url": "http://localhost:8080",
          "icon": "Globe",
          "description": "Service description",
          "tags": ["core"]
        }
      ]
    }
  ]
}
```

## Persistence model

| Data | Storage key | Lifetime |
| --- | --- | --- |
| Current service layout | `infraui_internal_services_config_v1` | Browser |
| Named preset library | `infraui_internal_services_presets_v1` | Browser |
| User settings | `infraui_user_settings_v1` | Browser |
| Audit log | `infraui_action_logs_v1` | Browser |

The keys are versioned so future format changes can migrate or reset individual data sets. No shared server or cross-browser synchronization exists.

## Audit model

`loggingManager` appends entries when the user creates or edits service data. Each entry contains a timestamp, level, action, detail, local user label, and build commit. Logs can be filtered and exported from the Logging & Audit view.

Audit data is intentionally local. There is no telemetry endpoint, background upload, cookie, or third-party analytics integration.

## Build pipeline

### Docker build

1. The Node.js builder installs the locked dependencies with `npm ci`.
2. Vite injects the commit and build timestamp into the compiled bundle.
3. Vite compiles the application into `dist/`.
4. The Nginx runtime stage copies only the compiled assets and `nginx.conf`.

The source `.env` file is excluded from the Docker build context. Compose reads it on the host to configure the published port, container name, and build labels.

### Nginx behavior

- `/healthz` returns a small plain-text response and is excluded from access logs.
- `/assets/` receives one-year immutable caching because Vite hashes asset filenames.
- Other paths fall back to `index.html` to support client-side navigation.
- The server sends basic anti-sniffing, framing, referrer, and permissions-policy headers.

## Configuration

Compose interpolation reads `.env` from the project directory:

```text
INFRAUI_PORT
INFRAUI_CONTAINER_NAME
INFRAUI_GIT_COMMIT
INFRAUI_BUILD_DATE
```

There are no application secrets in this architecture. The service has no internal API, database, or peer service. A future service integration should use a deployment-platform secret and must not pass a secret into the browser bundle.

## Security boundaries

- The browser stores display preferences and links, not authentication secrets.
- The container image contains no `.env`, credential, private endpoint, or database configuration.
- Nginx does not proxy requests to internal or external APIs.
- The service-link URL is user-controlled and rendered as a normal navigation link.
- Preset JSON is imported only after structural validation; it is not executed as code.

## Extension guidance

A future extension can add a backend without changing the service-directory model. Recommended boundaries are:

- keep browser layout state separate from shared server state;
- move shared authentication and persistence behind an explicit API;
- inject server secrets only into the server process;
- document new environment variables in `.env.example` and this file;
- add an authenticated health or readiness endpoint if startup dependencies are introduced.

Avoid adding fixed service endpoints or credentials to source files. A generic browser-side API client must also account for CORS and the fact that any value shipped to the browser is public.
