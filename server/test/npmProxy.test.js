import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeProxyHosts } from '../npmProxy.js';

test('sanitizes NPM Proxy Manager hosts to the browser-safe shape', () => {
  const hosts = sanitizeProxyHosts([
    {
      id: 7,
      domain_names: ['service-host'],
      forward_host: 'backend-host',
      forward_port: 8080,
      comment: 'Application service',
      enabled: true,
      extra_secret_field: 'not returned'
    }
  ]);

  assert.equal(hosts.length, 1);
  assert.deepEqual(hosts[0].domainNames, ['service-host']);
  assert.equal(hosts[0].forwardPort, '8080');
  assert.equal(hosts[0].extra_secret_field, undefined);
});
