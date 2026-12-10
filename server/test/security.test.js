import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import {
  ApiError,
  createPasswordVerifier,
  createSessionToken,
  decryptSecret,
  encryptSecret,
  maskSecret,
  normalizeApiToken,
  normalizeProxyAddress,
  sanitizeSettings,
  verifyPassword,
  verifySessionToken
} from '../security.js';

test('encrypts and decrypts a secret with AES-256-GCM', () => {
  const key = randomBytes(32);
  const encrypted = encryptSecret('application-password', key);

  assert.notEqual(encrypted.ciphertext, 'application-password');
  assert.equal(decryptSecret(encrypted, key), 'application-password');
});

test('rejects a modified encrypted secret', () => {
  const key = randomBytes(32);
  const encrypted = encryptSecret('application-password', key);
  encrypted.authTag = Buffer.from('invalid-auth-tag').toString('base64');

  assert.throws(() => decryptSecret(encrypted, key), ApiError);
});

test('creates and verifies a scrypt password verifier', async () => {
  const verifier = await createPasswordVerifier('correct horse battery staple');
  assert.equal(await verifyPassword('correct horse battery staple', verifier), true);
  assert.equal(await verifyPassword('incorrect password', verifier), false);
});

test('creates and verifies an expiring signed admin session', () => {
  const key = randomBytes(32);
  const token = createSessionToken(Date.now() + 60_000, key);

  assert.equal(verifySessionToken(token, key), true);
  assert.equal(verifySessionToken(createSessionToken(Date.now() - 1, key), key), false);
  assert.equal(verifySessionToken(`${token}tampered`, key), false);
});

test('normalizes proxy addresses and bearer tokens', () => {
  assert.equal(normalizeProxyAddress('http://proxy-manager:81/'), 'http://proxy-manager:81');
  assert.equal(normalizeApiToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.throws(() => normalizeProxyAddress('ftp://proxy-manager'), ApiError);
  assert.throws(() => normalizeProxyAddress('http://user:pass@proxy-manager'), ApiError);
});

test('masks short and long secrets', () => {
  assert.equal(maskSecret('short'), '••••••••');
  assert.equal(maskSecret('1234567890abcdef'), '1234••••cdef');
});

test('sanitizes persisted settings to the supported shape', () => {
  const settings = sanitizeSettings({
    profile: { displayName: 'Operator', email: 'operator@localhost', avatar: '' },
    appearance: { tint: 'not-a-tint', verboseLogging: 'yes' },
    navigation: { settings: false, unknown: true },
    unexpected: 'removed'
  });

  assert.equal(settings.appearance.tint, 'sky');
  assert.equal(settings.appearance.verboseLogging, false);
  assert.equal(settings.navigation.settings, false);
  assert.equal(settings.navigation.internalServices, undefined);
  assert.equal(settings.unexpected, undefined);
});
