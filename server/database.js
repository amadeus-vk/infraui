import { readFileSync } from 'node:fs';
import pg from 'pg';
import { config, INITIAL_TABLES } from './config.js';
import {
  ApiError,
  createPasswordVerifier,
  decryptSecret,
  encryptSecret,
  generateApplicationPassword,
  normalizeDatabaseInput,
  verifyPassword
} from './security.js';

const { Client, Pool } = pg;
const INITIAL_SCHEMA_SQL = readFileSync(
  new URL('./sql/001-initial-schema.sql', import.meta.url),
  'utf8'
);

let adminPool = null;
let applicationPool = null;

function poolOptions(overrides = {}) {
  const useSsl = overrides.ssl ?? config.database.ssl;
  return {
    host: overrides.host ?? config.database.host,
    port: overrides.port ?? config.database.port,
    database: overrides.database ?? config.database.database,
    user: overrides.user ?? config.database.adminUser,
    password: overrides.password ?? config.database.adminPassword,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    connectionTimeoutMillis: overrides.connectionTimeoutMillis ?? config.database.connectionTimeoutMillis,
    idleTimeoutMillis: overrides.idleTimeoutMillis ?? config.database.idleTimeoutMillis,
    max: overrides.max ?? config.database.maxConnections,
    allowExitOnIdle: true
  };
}

function quoteIdentifier(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function quoteLiteral(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

export function toDatabaseError(error, context = 'Database operation') {
  if (error instanceof ApiError) return error;

  const code = error?.code || error?.cause?.code || '';
  const messages = {
    ECONNREFUSED: 'The database refused the connection. Check the host and port.',
    ENOTFOUND: 'The database host could not be resolved.',
    ETIMEDOUT: 'The database connection timed out.',
    ECONNRESET: 'The database connection was reset.',
    '28P01': 'The database rejected the supplied credentials.',
    '3D000': 'The selected database does not exist.',
    '28000': 'The selected database user is not allowed to connect.',
    '42P07': 'A database object with that name already exists.'
  };

  const message = messages[code] || `${context} failed.`;
  console.error(`[database] ${context}:`, {
    code: code || 'UNKNOWN',
    message: error?.message || String(error)
  });

  const status = ['28P01', '3D000', '28000'].includes(code) ? 400 : 503;
  return new ApiError(status, code || 'DATABASE_ERROR', message);
}

export function getAdminPool() {
  if (!config.database.adminPassword) {
    throw new ApiError(
      503,
      'DATABASE_ADMIN_NOT_CONFIGURED',
      'The database-admin connection is not configured on the server.'
    );
  }

  if (!adminPool) {
    adminPool = new Pool(poolOptions());
  }
  return adminPool;
}

export function resetApplicationPool() {
  if (applicationPool) {
    applicationPool.end().catch(() => {});
  }
  applicationPool = null;
}

function applicationPoolOptions(metadata) {
  return poolOptions({
    host: metadata.host,
    port: metadata.port,
    database: metadata.database,
    user: metadata.user,
    password: decryptSecret(metadata.encryptedPassword),
    max: config.database.maxConnections
  });
}

export async function getApplicationPool() {
  if (applicationPool) return applicationPool;

  const metadata = await readSetupMetadata();
  if (!metadata) {
    throw new ApiError(
      409,
      'DATABASE_SETUP_REQUIRED',
      'The database setup wizard must be completed before settings can be used.'
    );
  }

  applicationPool = new Pool(applicationPoolOptions(metadata));
  return applicationPool;
}

export async function readSetupMetadata() {
  const pool = getAdminPool();
  const tableResult = await pool.query(
    "SELECT to_regclass('infraui.setup_metadata')::text AS table_name"
  );
  if (!tableResult.rows[0]?.table_name) return null;

  const result = await pool.query(
    "SELECT value FROM infraui.setup_metadata WHERE key = 'application'"
  );
  return result.rows[0]?.value || null;
}

export async function testDatabaseConnection(input) {
  const normalized = normalizeDatabaseInput(input, {
    host: config.database.host,
    port: config.database.port,
    database: config.database.database,
    adminUser: config.database.adminUser
  });
  const client = new Client(
    poolOptions({
      host: normalized.host,
      port: normalized.port,
      database: normalized.database,
      user: normalized.adminUser,
      password: normalized.adminPassword,
      max: 1
    })
  );

  try {
    await client.connect();
    const result = await client.query(
      'SELECT current_database() AS database, current_user AS username, version() AS server_version'
    );
    return {
      database: result.rows[0].database,
      username: result.rows[0].username,
      serverVersion: String(result.rows[0].server_version || '').split(' ').slice(0, 2).join(' ')
    };
  } catch (error) {
    throw toDatabaseError(error, 'Database connection test');
  } finally {
    await client.end().catch(() => {});
  }
}

export async function initializeDatabase(input) {
  const normalized = normalizeDatabaseInput(input, {
    host: config.database.host,
    port: config.database.port,
    database: config.database.database,
    adminUser: config.database.adminUser,
    applicationUser: config.database.applicationUser
  });
  const applicationPassword =
    normalized.applicationPassword || generateApplicationPassword();
  const adminVerifier = await createPasswordVerifier(normalized.adminPassword);
  const encryptedPassword = encryptSecret(applicationPassword);
  const client = new Client(
    poolOptions({
      host: normalized.host,
      port: normalized.port,
      database: normalized.database,
      user: normalized.adminUser,
      password: normalized.adminPassword,
      max: 1
    })
  );

  try {
    await client.connect();
    await client.query('BEGIN');

    const roleResult = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [
      normalized.applicationUser
    ]);
    const roleSql = roleResult.rowCount
      ? `ALTER ROLE ${quoteIdentifier(normalized.applicationUser)} WITH LOGIN PASSWORD ${quoteLiteral(applicationPassword)} NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION`
      : `CREATE ROLE ${quoteIdentifier(normalized.applicationUser)} WITH LOGIN PASSWORD ${quoteLiteral(applicationPassword)} NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION`;
    await client.query(roleSql);

    await client.query(INITIAL_SCHEMA_SQL);
    await client.query(
      `ALTER SCHEMA infraui OWNER TO ${quoteIdentifier(normalized.adminUser)}`
    );
    await client.query(
      `GRANT CONNECT ON DATABASE ${quoteIdentifier(normalized.database)} TO ${quoteIdentifier(normalized.applicationUser)}`
    );
    await client.query(
      `GRANT USAGE ON SCHEMA infraui TO ${quoteIdentifier(normalized.applicationUser)}`
    );

    await client.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON infraui.application_settings TO ${quoteIdentifier(normalized.applicationUser)}`
    );
    await client.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON infraui.integration_settings TO ${quoteIdentifier(normalized.applicationUser)}`
    );
    await client.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON infraui.action_logs TO ${quoteIdentifier(normalized.applicationUser)}`
    );
    await client.query(
      `GRANT USAGE, SELECT ON SEQUENCE infraui.action_logs_id_seq TO ${quoteIdentifier(normalized.applicationUser)}`
    );
    await client.query(
      `GRANT SELECT ON infraui.application_users TO ${quoteIdentifier(normalized.applicationUser)}`
    );
    await client.query(
      `INSERT INTO infraui.application_users (id, username, display_name)
       VALUES (1, $1, 'Infra UI Application')
       ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username, updated_at = NOW()`,
      [normalized.applicationUser]
    );

    const metadata = {
      host: normalized.host,
      port: normalized.port,
      database: normalized.database,
      user: normalized.applicationUser,
      encryptedPassword,
      adminVerifier,
      initializedAt: new Date().toISOString()
    };
    await client.query(
      `INSERT INTO infraui.setup_metadata (key, value)
       VALUES ('application', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [JSON.stringify(metadata)]
    );

    await client.query('COMMIT');
    resetApplicationPool();

    const applicationTest = await testApplicationConnection(metadata);
    return {
      configured: true,
      applicationUser: normalized.applicationUser,
      database: normalized.database,
      tables: INITIAL_TABLES,
      applicationConnection: applicationTest
    };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw toDatabaseError(error, 'Database initialization');
  } finally {
    await client.end().catch(() => {});
  }
}

export async function testApplicationConnection(metadata) {
  const client = new Client(applicationPoolOptions(metadata));
  try {
    await client.connect();
    const result = await client.query(
      'SELECT current_database() AS database, current_user AS username'
    );
    return {
      database: result.rows[0].database,
      username: result.rows[0].username
    };
  } catch (error) {
    throw toDatabaseError(error, 'Application database connection test');
  } finally {
    await client.end().catch(() => {});
  }
}

export async function getSetupStatus() {
  const defaults = {
    host: config.database.host,
    port: config.database.port,
    database: config.database.database,
    adminUser: config.database.adminUser,
    applicationUser: config.database.applicationUser
  };

  let databaseReachable = false;
  let metadata = null;
  let applicationReady = false;
  let lastError = null;

  try {
    const pool = getAdminPool();
    await pool.query('SELECT 1');
    databaseReachable = true;
    metadata = await readSetupMetadata();
    if (metadata) {
      await testApplicationConnection(metadata);
      applicationReady = true;
    }
  } catch (error) {
    lastError = error instanceof ApiError ? error.message : 'Database setup status unavailable.';
  }

  return {
    configured: applicationReady,
    databaseReachable,
    applicationReady,
    applicationUser: metadata?.user || defaults.applicationUser,
    initializedAt: metadata?.initializedAt || null,
    tables: applicationReady ? INITIAL_TABLES : [],
    defaults,
    error: lastError
  };
}

export async function verifyAdminPassword(password) {
  const metadata = await readSetupMetadata();
  if (!metadata?.adminVerifier) {
    throw new ApiError(
      409,
      'DATABASE_SETUP_REQUIRED',
      'The database setup wizard has not been completed.'
    );
  }

  const verified = await verifyPassword(password, metadata.adminVerifier);
  if (!verified) {
    throw new ApiError(401, 'ADMIN_PASSWORD_INVALID', 'The database-admin password is incorrect.');
  }
  return metadata;
}

export async function revealApplicationPassword(password) {
  const metadata = await verifyAdminPassword(password);
  return {
    applicationUser: metadata.user,
    applicationPassword: decryptSecret(metadata.encryptedPassword),
    database: metadata.database
  };
}

export async function getStoredSettings() {
  const pool = await getApplicationPool();
  try {
    const result = await pool.query(
      'SELECT settings, updated_at FROM infraui.application_settings WHERE id = 1'
    );
    return {
      settings: result.rows[0]?.settings || {},
      updatedAt: result.rows[0]?.updated_at || null
    };
  } catch (error) {
    throw toDatabaseError(error, 'Settings read');
  }
}

export async function saveStoredSettings(settings) {
  const pool = await getApplicationPool();
  try {
    const result = await pool.query(
      `INSERT INTO infraui.application_settings (id, settings)
       VALUES (1, $1::jsonb)
       ON CONFLICT (id) DO UPDATE SET settings = EXCLUDED.settings, updated_at = NOW()
       RETURNING updated_at`,
      [JSON.stringify(settings)]
    );
    return result.rows[0]?.updated_at || null;
  } catch (error) {
    throw toDatabaseError(error, 'Settings write');
  }
}

export async function getIntegration(serviceName) {
  const pool = await getApplicationPool();
  try {
    const result = await pool.query(
      `SELECT service_name, address, secret_ciphertext, secret_iv, secret_auth_tag,
              configuration, updated_at
         FROM infraui.integration_settings
        WHERE service_name = $1`,
      [serviceName]
    );
    return result.rows[0] || null;
  } catch (error) {
    throw toDatabaseError(error, 'Integration settings read');
  }
}

export async function saveIntegration(serviceName, address, encryptedSecret = null) {
  const pool = await getApplicationPool();
  try {
    const result = await pool.query(
      `INSERT INTO infraui.integration_settings
         (service_name, address, secret_ciphertext, secret_iv, secret_auth_tag, updated_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (service_name) DO UPDATE SET
         address = EXCLUDED.address,
         secret_ciphertext = EXCLUDED.secret_ciphertext,
         secret_iv = EXCLUDED.secret_iv,
         secret_auth_tag = EXCLUDED.secret_auth_tag,
         updated_at = NOW()
       RETURNING updated_at`,
      [
        serviceName,
        address,
        encryptedSecret?.ciphertext || null,
        encryptedSecret?.iv || null,
        encryptedSecret?.authTag || null
      ]
    );
    return result.rows[0]?.updated_at || null;
  } catch (error) {
    throw toDatabaseError(error, 'Integration settings write');
  }
}

export async function closeDatabasePools() {
  resetApplicationPool();
  if (adminPool) {
    const pool = adminPool;
    adminPool = null;
    await pool.end().catch(() => {});
  }
}
