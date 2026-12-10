import { describe, it, expect } from 'vitest';
import { formatProxyHostsAsGroup } from '../src/utils/proxyFetcher';

describe('NPM proxy host formatting', () => {
  it('creates a discovered service group without duplicating existing services', () => {
    const group = formatProxyHostsAsGroup(
      [
        {
          id: 1,
          domainNames: ['payments-api'],
          forwardHost: 'payments-backend',
          forwardPort: '8080',
          comment: 'Payments API'
        },
        {
          id: 2,
          domainNames: ['worker'],
          forwardHost: 'worker-backend',
          forwardPort: '9000',
          comment: ''
        }
      ],
      [
        {
          id: 'existing',
          services: [{ name: 'Payments API', url: 'https://payments-api' }]
        }
      ]
    );

    expect(group.id).toBe('group-discovered-npm-proxy');
    expect(group.services).toHaveLength(1);
    expect(group.services[0].name).toBe('Worker');
    expect(group.services[0].url).toBe('https://worker');
    expect(group.services[0].tags).toContain('npm-proxy');
  });
});
