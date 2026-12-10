import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual
} from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);

const SCRYPT_COST = 16384;
const SCRYPT_BLOCK_SIZE = 8;
const SCRYPT_PARALLELIZATION = 1;
const SCRYPT_KEY_LENGTH = 64;
const ENCRYPTION_KEY_LENGTH = 32;

export class ApiError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function requireString(value, field, { maxLength = 255, minLength = 1 } = {}) {
  if (typeof value !== 'string') {
    throw new ApiError(400, 'INVALID_INPUT', `${field} must be a string.`);
  }

  const normalized = value.trim();
  if (normalized.length < minLength) {
    throw new ApiError(400, 'INVALID_INPUT', `${field} is required.`);
  }
  if (normalized.length > maxLength) {
    throw new ApiError(400, 'INVALID_INPUT', `${field} must be ${maxLength} characters or fewer.`);
  }
  return normalized;
}

export function requireSecret(value, field, { maxLength = 4096 } = {}) {
  if (typeof value !== 'string' || value.length === 0) {
    throw new ApiError(400, 'INVALID_INPUT', `${field} is required.`);
  }
  if (value.length > maxLength) {
    throw new ApiError(400, 'INVALID_INPUT', `${field} must be ${maxLength} characters or fewer.`);
  }
  return value;
}

export function validateDatabaseIdentifier(value, field) {
  const normalized = requireString(value, field, { maxLength: 63 });
  if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(normalized)) {
    throw new ApiError(
      400,
      'INVALID_INPUT',
      `${field} may contain only letters, numbers, underscores, and hyphens, and must start with a letter or underscore.`
    );
  }
  return normalized;
}

export function normalizeDatabaseInput(input = {}, defaults = {}) {
  const host = requireString(input.host ?? defaults.host, 'Database host', { maxLength: 255 });
  if (/[\s/\\\0]/.test(host)) {
    throw new ApiError(400, 'INVALID_INPUT', 'Database host contains invalid characters.');
  }

  const port = Number(input.port ?? defaults.port ?? 5432);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ApiError(400, 'INVALID_INPUT', 'Database port must be between 1 and 65535.');
  }

  const database = validateDatabaseIdentifier(
    input.database ?? defaults.database,
    'Database name'
  );
  const adminUser = validateDatabaseIdentifier(
    input.adminUser ?? defaults.adminUser,
    'Database admin user'
  );
  const adminPassword = requireSecret(
    input.adminPassword ?? defaults.adminPassword,
    'Database admin password',
    { maxLength: 1024 }
  );

  const applicationUser = validateDatabaseIdentifier(
    input.applicationUser ?? defaults.applicationUser ?? 'infraui_app',
    'Application database user'
  );

  const applicationPassword =
    input.applicationPassword === undefined || input.applicationPassword === null
      ? ''
      : String(input.applicationPassword);

  if (applicationPassword && (applicationPassword.length < 16 || applicationPassword.length > 1024)) {
    throw new ApiError(
      400,
      'INVALID_INPUT',
      'Application database password must contain between 16 and 1024 characters.'
    );
  }

  return {
    host,
    port,
    database,
    adminUser,
    adminPassword,
    applicationUser,
    applicationPassword
  };
}

export function normalizeProxyAddress(value) {
  const raw = requireString(value, 'NPM Proxy Manager address', { maxLength: 2048 });
  let parsed;

  try {
    parsed = new URL(raw);
  } catch {
    throw new ApiError(400, 'INVALID_INPUT', 'NPM Proxy Manager address must be a valid URL.');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new ApiError(400, 'INVALID_INPUT', 'NPM Proxy Manager address must use HTTP or HTTPS.');
  }
  if (parsed.username || parsed.password) {
    throw new ApiError(400, 'INVALID_INPUT', 'NPM Proxy Manager address must not contain credentials.');
  }

  parsed.search = '';
  parsed.hash = '';
  return parsed.toString().replace(/\/$/, '');
}

export function normalizeApiToken(value) {
  const token = requireString(value, 'API token', { maxLength: 4096 });
  return token.replace(/^Bearer\s+/i, '').trim();
}

export function maskSecret(value) {
  if (!value) return '';
  const secret = String(value);
  if (secret.length <= 10) return '••••••••';
  return `${secret.slice(0, 4)}••••${secret.slice(-4)}`;
}

export function generateApplicationPassword() {
  return `Iui_${randomBytes(24).toString('base64url')}`;
}

export function getEncryptionKey(encodedKey = process.env.INFRAUI_SECRET_KEY) {
  if (!encodedKey) {
    throw new ApiError(
      503,
      'SECRET_KEY_MISSING',
      'INFRAUI_SECRET_KEY is not configured for the application server.'
    );
  }

  let key;
  if (/^[a-f0-9]{64}$/i.test(encodedKey)) {
    key = Buffer.from(encodedKey, 'hex');
  } else {
    key = Buffer.from(encodedKey, 'base64');
  }

  if (key.length !== ENCRYPTION_KEY_LENGTH) {
    throw new ApiError(
      503,
      'SECRET_KEY_INVALID',
      'INFRAUI_SECRET_KEY must be a 32-byte hex or base64 value.'
    );
  }
  return key;
}

export function encryptSecret(value, key = getEncryptionKey()) {
  if (typeof value !== 'string' || !value) {
    throw new ApiError(400, 'INVALID_INPUT', 'A secret value is required.');
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64')
  };
}

export function decryptSecret(encrypted, key = getEncryptionKey()) {
  if (!encrypted?.ciphertext || !encrypted?.iv || !encrypted?.authTag) {
    throw new ApiError(500, 'SECRET_DECRYPT_FAILED', 'The encrypted secret is incomplete.');
  }

  try {
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key,
      Buffer.from(encrypted.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(encrypted.authTag, 'base64'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(encrypted.ciphertext, 'base64')),
      decipher.final()
    ]);
    return plaintext.toString('utf8');
  } catch {
    throw new ApiError(500, 'SECRET_DECRYPT_FAILED', 'The encrypted secret could not be decrypted.');
  }
}

export async function createPasswordVerifier(password) {
  const normalized = requireSecret(password, 'Password', { maxLength: 1024 });
  const salt = randomBytes(16);
  const derived = await scrypt(normalized, salt, SCRYPT_KEY_LENGTH, {
    N: SCRYPT_COST,
    r: SCRYPT_BLOCK_SIZE,
    p: SCRYPT_PARALLELIZATION,
    maxmem: 64 * 1024 * 1024
  });

  return [
    'scrypt',
    SCRYPT_COST,
    SCRYPT_BLOCK_SIZE,
    SCRYPT_PARALLELIZATION,
    salt.toString('base64'),
    derived.toString('base64')
  ].join('$');
}

export async function verifyPassword(password, verifier) {
  if (typeof password !== 'string' || !password || typeof verifier !== 'string') return false;

  const [algorithm, cost, blockSize, parallelization, saltValue, hashValue] = verifier.split('$');
  if (
    algorithm !== 'scrypt' ||
    Number(cost) !== SCRYPT_COST ||
    Number(blockSize) !== SCRYPT_BLOCK_SIZE ||
    Number(parallelization) !== SCRYPT_PARALLELIZATION ||
    !saltValue ||
    !hashValue
  ) {
    return false;
  }

  try {
    const expected = Buffer.from(hashValue, 'base64');
    const actual = await scrypt(password, Buffer.from(saltValue, 'base64'), expected.length, {
      N: Number(cost),
      r: Number(blockSize),
      p: Number(parallelization),
      maxmem: 64 * 1024 * 1024
    });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function createSessionToken(expiresAt, key = getEncryptionKey()) {
  const payload = String(expiresAt);
  const signature = createHmac('sha256', key).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token, key = getEncryptionKey()) {
  if (typeof token !== 'string') return false;
  const separator = token.lastIndexOf('.');
  if (separator <= 0) return false;

  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = createHmac('sha256', key).update(payload).digest('base64url');
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (actualBuffer.length !== expectedBuffer.length) return false;
  if (!timingSafeEqual(actualBuffer, expectedBuffer)) return false;

  const expiresAt = Number(payload);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}

export function sanitizeSettings(settings = {}) {
  const allowedTints = new Set(['sky', 'emerald', 'indigo', 'violet', 'amber', 'rose']);
  const profile = settings.profile || {};
  const appearance = settings.appearance || {};
  const navigation = settings.navigation || {};

  const displayName = String(profile.displayName || 'Infrastructure Operator').slice(0, 100);
  const email = String(profile.email || '').slice(0, 254);
  const avatar = String(profile.avatar || '');
  if (avatar && (!avatar.startsWith('data:image/') || avatar.length > 400000)) {
    throw new ApiError(400, 'INVALID_SETTINGS', 'Avatar must be a local image smaller than 256 KB.');
  }

  const sanitizedNavigation = {};
  for (const key of [
    'internal-services',
    'about-us',
    'profile',
    'logging',
    'settings'
  ]) {
    sanitizedNavigation[key] = navigation[key] !== false;
  }

  return {
    profile: {
      displayName,
      email,
      avatar
    },
    appearance: {
      tint: allowedTints.has(appearance.tint) ? appearance.tint : 'sky',
      verboseLogging: appearance.verboseLogging === true
    },
    navigation: sanitizedNavigation
  };
}
