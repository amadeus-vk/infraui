import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiClientError,
  saveRemoteSettings,
  testDatabaseSetup
} from '../src/utils/apiClient';

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('API client', () => {
  it('sends setup connection data as JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ success: true, data: { database: 'infraui' } })
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await testDatabaseSetup({
      host: 'postgres',
      port: 5432,
      database: 'infraui',
      adminUser: 'postgres',
      adminPassword: 'admin-password'
    });

    expect(result.database).toBe('infraui');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/setup/test',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          host: 'postgres',
          port: 5432,
          database: 'infraui',
          adminUser: 'postgres',
          adminPassword: 'admin-password'
        })
      })
    );
  });

  it('surfaces server error codes and messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          {
            success: false,
            error: { code: 'DATABASE_SETUP_REQUIRED', message: 'Setup is required.' }
          },
          409
        )
      )
    );

    await expect(saveRemoteSettings({})).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 409,
      code: 'DATABASE_SETUP_REQUIRED',
      message: 'Setup is required.'
    });
    await expect(saveRemoteSettings({})).rejects.toBeInstanceOf(ApiClientError);
  });
});
