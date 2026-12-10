import { fetchNpmProxyHosts } from './apiClient';

function normalizeUrl(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/+$/, '');
}

function serviceUrl(domain) {
  if (!domain) return '';
  if (/^https?:\/\//i.test(domain)) return domain;
  return `https://${domain}`;
}

function displayName(domain, fallback) {
  const first = String(domain || '').split('.')[0];
  const cleaned = first.replace(/[-_]+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function iconForDomain(domain) {
  const value = String(domain || '').toLowerCase();
  if (value.includes('database') || value.includes('postgres')) return 'Database';
  if (value.includes('grafana') || value.includes('metric')) return 'AreaChart';
  if (value.includes('git')) return 'GitBranch';
  if (value.includes('workflow') || value.includes('n8n')) return 'Workflow';
  if (value.includes('monitor') || value.includes('uptime')) return 'Activity';
  return 'Globe';
}

export function formatProxyHostsAsGroup(hosts, existingGroups = []) {
  const existingUrls = new Set();
  const existingNames = new Set();

  for (const group of existingGroups || []) {
    if (group.id === 'group-discovered-npm-proxy') continue;
    for (const service of group.services || []) {
      if (service.url) existingUrls.add(normalizeUrl(service.url));
      if (service.name) existingNames.add(String(service.name).toLowerCase());
    }
  }

  const services = [];
  for (const host of hosts || []) {
    const domain = host.domainNames?.[0] || '';
    const url = serviceUrl(domain);
    const name = displayName(domain, `Proxy host ${host.id}`);
    if (!url || existingUrls.has(normalizeUrl(url)) || existingNames.has(name.toLowerCase())) continue;

    existingUrls.add(normalizeUrl(url));
    existingNames.add(name.toLowerCase());
    services.push({
      id: `npm-proxy-${host.id}`,
      name,
      url,
      icon: iconForDomain(domain),
      description: host.comment || `Proxy target ${host.forwardHost}:${host.forwardPort}`.trim(),
      tags: ['npm-proxy', 'auto-discovered']
    });
  }

  return {
    id: 'group-discovered-npm-proxy',
    title: 'Discovered Services (NPM Proxy)',
    description: `${services.length} service${services.length === 1 ? '' : 's'} discovered from the configured NPM Proxy Manager`,
    hidden: false,
    is_shared: true,
    services
  };
}

export async function fetchProxyServices(existingGroups = []) {
  const response = await fetchNpmProxyHosts();
  return formatProxyHostsAsGroup(response.hosts || [], existingGroups);
}
