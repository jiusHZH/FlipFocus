import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const keyLength = 64;
const dummyHash = `${randomBytes(16).toString('hex')}:${randomBytes(keyLength).toString('hex')}`;

export function hashSeedPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, keyLength);
  return `${salt}:${hash.toString('hex')}`;
}

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await deriveKey(password, salt, keyLength);
  return `${salt}:${hash.toString('hex')}`;
}

export async function verifyPassword(password, storedHash) {
  const valid = typeof storedHash === 'string' && /^[a-f0-9]{32}:[a-f0-9]{128}$/u.test(storedHash);
  const [salt, hash] = (valid ? storedHash : dummyHash).split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = await deriveKey(password, salt, keyLength);
  return timingSafeEqual(expected, actual) && valid;
}
