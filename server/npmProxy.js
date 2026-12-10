import { ApiError, normalizeApiToken } from './security.js';

function proxyHostsUrl(address) {
  const base = address.endsWith('/') ? address : `${address}/`;
  return new URL('api/nginx/proxy-hosts', base).toString();
}

function extractHosts(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.result)) return payload.result;
  return [];
}

export function sanitizeProxyHosts(hosts) {
  return hosts.map((host, index) => ({
    id: String(host?.id ?? index),
    domainNames: Array.isArray(host?.domain_names)
      ? host.domain_names.map(String)
      : host?.domain_names
        ? [String(host.domain_names)]
        : [],
    forwardHost: host?.forward_host ? String(host.forward_host) : '',
    forwardPort: host?.forward_port ? String(host.forward_port) : '',
    comment: host?.comment ? String(host.comment).slice(0, 500) : '',
    enabled: host?.enabled !== false
  }));
}

export async function requestNpmProxyHosts(address, apiToken, timeoutMs = 8000) {
  const token = normalizeApiToken(apiToken);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(proxyHostsUrl(address), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`
      },
      signal: controller.signal
    });

    let payload = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json().catch(() => null);
    }

    if (!response.ok) {
      const message =
        response.status === 401 || response.status === 403
          ? 'The NPM Proxy Manager rejected the API token.'
          : `The NPM Proxy Manager returned HTTP ${response.status}.`;
      throw new ApiError(response.status === 401 || response.status === 403 ? 401 : 502, 'NPM_PROXY_ERROR', message);
    }

    const hosts = extractHosts(payload);
    return sanitizeProxyHosts(hosts);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === 'AbortError') {
      throw new ApiError(504, 'NPM_PROXY_TIMEOUT', 'The NPM Proxy Manager connection timed out.');
    }
    throw new ApiError(502, 'NPM_PROXY_UNREACHABLE', 'The NPM Proxy Manager could not be reached.');
  } finally {
    clearTimeout(timeout);
  }
}
