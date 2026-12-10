const API_ROOT = '/api';

export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR' } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

async function request(path, options = {}) {
  const { body, headers, ...fetchOptions } = options;
  const response = await fetch(`${API_ROOT}${path}`, {
    credentials: 'same-origin',
    ...fetchOptions,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(headers || {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null);
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiClientError(
      payload?.error?.message || `The server returned HTTP ${response.status}.`,
      {
        status: response.status,
        code: payload?.error?.code || 'API_ERROR'
      }
    );
  }

  return payload?.data;
}

export function getSetupStatus() {
  return request('/setup/status');
}

export function testDatabaseSetup(database) {
  return request('/setup/test', {
    method: 'POST',
    body: database
  });
}

export function initializeDatabaseSetup(database) {
  return request('/setup/initialize', {
    method: 'POST',
    body: database
  });
}

export function revealApplicationPassword(adminPassword) {
  return request('/setup/reveal', {
    method: 'POST',
    body: { adminPassword }
  });
}

export function verifyAdminPassword(adminPassword) {
  return request('/auth/admin/verify', {
    method: 'POST',
    body: { adminPassword }
  });
}

export function getRemoteSettings() {
  return request('/settings');
}

export function saveRemoteSettings(settings) {
  return request('/settings', {
    method: 'PUT',
    body: { settings }
  });
}

export function getNpmProxySettings() {
  return request('/integrations/npm-proxy');
}

export function saveNpmProxySettings({ address, apiToken }) {
  return request('/integrations/npm-proxy', {
    method: 'PUT',
    body: { address, apiToken }
  });
}

export function testNpmProxyConnection({ address, apiToken }) {
  return request('/integrations/npm-proxy/test', {
    method: 'POST',
    body: { address, apiToken }
  });
}

export function fetchNpmProxyHosts() {
  return request('/integrations/npm-proxy/hosts');
}
