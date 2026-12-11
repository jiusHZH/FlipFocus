import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const keyLength = 64;
const dummyHash = `${randomBytes(16).toString('hex')}:${randomBytes(keyLength).toString('hex')}`;

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, keyLength);
  return `${salt}:${hash.toString('hex')}`;
}

export function verifyPassword(password, storedHash = dummyHash) {
  const [salt, hash] = storedHash.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, keyLength);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
