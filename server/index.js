import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import {
  closeDatabasePools,
  getIntegration,
  getSetupStatus,
  getStoredSettings,
  initializeDatabase,
  revealApplicationPassword,
  saveIntegration,
  saveStoredSettings,
  testDatabaseConnection,
  verifyAdminPassword
} from './database.js';
import { requestNpmProxyHosts } from './npmProxy.js';
import {
  ApiError,
  createSessionToken,
  decryptSecret,
  encryptSecret,
  getEncryptionKey,
  maskSecret,
  normalizeApiToken,
  normalizeProxyAddress,
  sanitizeSettings,
  verifySessionToken
} from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '../dist');
const ADMIN_COOKIE = 'infraui_admin_session';
const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.server.trustProxy);
app.use(express.json({ limit: '512kb' }));
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy':
      "default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'"
  });
  next();
});

function parseCookies(header = '') {
  return header.split(';').reduce((cookies, part) => {
    const separator = part.indexOf('=');
    if (separator < 0) return cookies;
    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (!key) return cookies;
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
    return cookies;
  }, {});
}

function issueAdminSession(res) {
  const expiresAt = Date.now() + config.server.adminSessionMinutes * 60 * 1000;
  const token = createSessionToken(expiresAt);
  res.cookie(ADMIN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.INFRAUI_COOKIE_SECURE === 'true',
    maxAge: config.server.adminSessionMinutes * 60 * 1000,
    path: '/'
  });
  return expiresAt;
}

function hasAdminSession(req) {
  const token = parseCookies(req.headers.cookie || '')[ADMIN_COOKIE];
  if (!token) return false;
  try {
    return verifySessionToken(token);
  } catch {
    return false;
  }
}

function requireAdminSession(req, _res, next) {
  if (!hasAdminSession(req)) {
    next(new ApiError(401, 'ADMIN_VERIFICATION_REQUIRED', 'Verify the database-admin password first.'));
    return;
  }
  next();
}

const rateLimitBuckets = new Map();
function rateLimit({ windowMs, maxRequests }) {
  return (req, _res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const current = rateLimitBuckets.get(key);

    if (!current || current.resetAt <= now) {
      rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    current.count += 1;
    if (current.count > maxRequests) {
      next(new ApiError(429, 'RATE_LIMITED', 'Too many attempts. Try again later.'));
      return;
    }
    next();
  };
}

const setupRateLimit = rateLimit({ windowMs: 10 * 60 * 1000, maxRequests: 20 });
const authRateLimit = rateLimit({ windowMs: 10 * 60 * 1000, maxRequests: 30 });

app.get('/healthz', (_req, res) => {
  res.type('text/plain').send('ok\n');
});

app.get('/api/health', async (_req, res, next) => {
  try {
    const setup = await getSetupStatus();
    res.json({
      success: true,
      data: {
        status: setup.databaseReachable ? 'UP' : 'DEGRADED',
        databaseReachable: setup.databaseReachable,
        databaseConfigured: setup.configured
      }
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/setup/status', async (_req, res, next) => {
  try {
    res.json({ success: true, data: await getSetupStatus() });
  } catch (error) {
    next(error);
  }
});

app.post('/api/setup/test', setupRateLimit, async (req, res, next) => {
  try {
    const result = await testDatabaseConnection(req.body || {});
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

app.post('/api/setup/initialize', setupRateLimit, async (req, res, next) => {
  try {
    const result = await initializeDatabase(req.body || {});
    issueAdminSession(res);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

app.post('/api/setup/reveal', setupRateLimit, async (req, res, next) => {
  try {
    const result = await revealApplicationPassword(req.body?.adminPassword);
    issueAdminSession(res);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/admin/verify', authRateLimit, async (req, res, next) => {
  try {
    await verifyAdminPassword(req.body?.adminPassword);
    const expiresAt = issueAdminSession(res);
    res.json({
      success: true,
      data: {
        authenticated: true,
        expiresAt: new Date(expiresAt).toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/auth/admin/logout', (_req, res) => {
  res.clearCookie(ADMIN_COOKIE, { path: '/' });
  res.json({ success: true, data: { authenticated: false } });
});

app.get('/api/settings', async (_req, res, next) => {
  try {
    res.json({ success: true, data: await getStoredSettings() });
  } catch (error) {
    next(error);
  }
});

app.put('/api/settings', async (req, res, next) => {
  try {
    const settings = sanitizeSettings(req.body?.settings || req.body || {});
    const updatedAt = await saveStoredSettings(settings);
    res.json({ success: true, data: { settings, updatedAt } });
  } catch (error) {
    next(error);
  }
});

app.get('/api/integrations/npm-proxy', async (_req, res, next) => {
  try {
    const integration = await getIntegration('npm-proxy');
    if (!integration) {
      res.json({
        success: true,
        data: {
          address: '',
          apiTokenMasked: '',
          hasApiToken: false,
          updatedAt: null
        }
      });
      return;
    }

    let apiTokenMasked = '';
    if (integration.secret_ciphertext) {
      apiTokenMasked = maskSecret(
        decryptSecret({
          ciphertext: integration.secret_ciphertext,
          iv: integration.secret_iv,
          authTag: integration.secret_auth_tag
        })
      );
    }

    res.json({
      success: true,
      data: {
        address: integration.address,
        apiTokenMasked,
        hasApiToken: Boolean(integration.secret_ciphertext),
        updatedAt: integration.updated_at
      }
    });
  } catch (error) {
    next(error);
  }
});

app.put('/api/integrations/npm-proxy', requireAdminSession, async (req, res, next) => {
  try {
    const address = normalizeProxyAddress(req.body?.address);
    const existing = await getIntegration('npm-proxy');
    let encryptedSecret = existing?.secret_ciphertext
      ? {
          ciphertext: existing.secret_ciphertext,
          iv: existing.secret_iv,
          authTag: existing.secret_auth_tag
        }
      : null;

    if (req.body?.apiToken) {
      encryptedSecret = encryptSecret(normalizeApiToken(req.body.apiToken));
    }

    const updatedAt = await saveIntegration('npm-proxy', address, encryptedSecret);
    res.json({
      success: true,
      data: {
        address,
        hasApiToken: Boolean(encryptedSecret),
        updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
});

app.post('/api/integrations/npm-proxy/test', requireAdminSession, async (req, res, next) => {
  try {
    const existing = await getIntegration('npm-proxy');
    const address = normalizeProxyAddress(req.body?.address || existing?.address);
    let apiToken = req.body?.apiToken ? normalizeApiToken(req.body.apiToken) : '';

    if (!apiToken && existing?.secret_ciphertext) {
      apiToken = decryptSecret({
        ciphertext: existing.secret_ciphertext,
        iv: existing.secret_iv,
        authTag: existing.secret_auth_tag
      });
    }
    if (!apiToken) {
      throw new ApiError(400, 'NPM_TOKEN_REQUIRED', 'An NPM Proxy Manager API token is required.');
    }

    const hosts = await requestNpmProxyHosts(address, apiToken);
    res.json({
      success: true,
      data: {
        reachable: true,
        authenticated: true,
        hostCount: hosts.length,
        address
      }
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/integrations/npm-proxy/hosts', requireAdminSession, async (_req, res, next) => {
  try {
    const integration = await getIntegration('npm-proxy');
    if (!integration?.address || !integration.secret_ciphertext) {
      throw new ApiError(
        409,
        'NPM_PROXY_NOT_CONFIGURED',
        'Configure the NPM Proxy Manager address and API token first.'
      );
    }

    const apiToken = decryptSecret({
      ciphertext: integration.secret_ciphertext,
      iv: integration.secret_iv,
      authTag: integration.secret_auth_tag
    });
    const hosts = await requestNpmProxyHosts(integration.address, apiToken);
    res.json({ success: true, data: { hosts } });
  } catch (error) {
    next(error);
  }
});

app.use('/api', (_req, _res, next) => {
  next(new ApiError(404, 'API_NOT_FOUND', 'The requested API route does not exist.'));
});

app.use(express.static(distPath, {
  etag: true,
  maxAge: '1h',
  setHeaders(res, filePath) {
    if (filePath.includes(`${path.sep}assets${path.sep}`)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  }
}));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.use((error, _req, res, _next) => {
  const status = error instanceof ApiError ? error.status : 500;
  const code = error instanceof ApiError ? error.code : 'INTERNAL_ERROR';
  const message = error instanceof ApiError ? error.message : 'An unexpected server error occurred.';

  if (!(error instanceof ApiError)) {
    console.error('[server] Unhandled request error:', error);
  }

  res.status(status).json({
    success: false,
    error: { code, message }
  });
});

const server = app.listen(config.server.port, config.server.host, () => {
  console.log(
    `[server] Infra UI API listening on ${config.server.host}:${config.server.port}`
  );
});

async function shutdown(signal) {
  console.log(`[server] ${signal} received; shutting down.`);
  server.close(async () => {
    await closeDatabasePools();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
