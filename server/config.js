function parsePort(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed < 65536 ? parsed : fallback;
}

function parseBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

function parseTrustProxy(value) {
  if (value === undefined || value === null || value === '') return false;
  const normalized = String(value).toLowerCase();
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return 1;
  const hops = Number(value);
  return Number.isInteger(hops) && hops > 0 ? hops : false;
}

export const config = Object.freeze({
  server: {
    host: process.env.INFRAUI_SERVER_HOST || '0.0.0.0',
    port: parsePort(process.env.INFRAUI_SERVER_PORT, 3000),
    trustProxy: parseTrustProxy(process.env.INFRAUI_TRUST_PROXY),
    adminSessionMinutes: parsePort(process.env.INFRAUI_ADMIN_SESSION_MINUTES, 15)
  },
  database: {
    host: process.env.INFRAUI_DB_HOST || 'postgres',
    port: parsePort(process.env.INFRAUI_DB_PORT, 5432),
    database: process.env.INFRAUI_DB_NAME || 'infraui',
    adminUser: process.env.INFRAUI_DB_ADMIN_USER || 'postgres',
    adminPassword: process.env.INFRAUI_DB_ADMIN_PASSWORD || '',
    applicationUser: process.env.INFRAUI_DB_APP_USER || 'infraui_app',
    ssl: parseBoolean(process.env.INFRAUI_DB_SSL, false),
    connectionTimeoutMillis: parsePort(process.env.INFRAUI_DB_CONNECT_TIMEOUT_MS, 5000),
    idleTimeoutMillis: parsePort(process.env.INFRAUI_DB_IDLE_TIMEOUT_MS, 30000),
    maxConnections: parsePort(process.env.INFRAUI_DB_MAX_CONNECTIONS, 5)
  }
});

export const INITIAL_TABLES = Object.freeze([
  'infraui.application_settings',
  'infraui.application_users',
  'infraui.integration_settings',
  'infraui.setup_metadata',
  'infraui.action_logs'
]);
