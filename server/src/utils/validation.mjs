import { HttpError } from '../middleware/errorHandler.mjs';

export function invalid(field, message) {
  throw new HttpError(400, 'VALIDATION_ERROR', message, { field });
}

export function jsonObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    invalid('body', 'Request body must be a JSON object.');
  }
  return value;
}

export function trimmedText(value, field, max) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed || [...trimmed].length > max) {
    invalid(field, `${field} must contain 1 to ${max} characters.`);
  }
  return trimmed;
}

export function emailAddress(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  const [local, domain, extra] = email.split('@');
  const validLocal = local.length <= 64 && /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/u.test(local);
  const labels = domain?.split('.') ?? [];
  const validDomain = labels.length >= 2 && labels.every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(label));
  if (email.length > 254 || extra !== undefined || !validLocal || !validDomain) {
    invalid('email', 'email must be a valid email address.');
  }
  return email;
}

export function passwordText(value, minimum = 6) {
  const max = 1024;
  const length = typeof value === 'string' && value.length <= 2 * max ? [...value].length : 0;
  if (length < minimum || length > max) {
    invalid('password', `password must contain ${minimum} to ${max} characters.`);
  }
  return value;
}

export function integer(value, field, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    invalid(field, `${field} must be an integer from ${min} to ${max}.`);
  }
  return value;
}

export function queryInteger(value, field, max = Number.MAX_SAFE_INTEGER) {
  if (typeof value !== 'string' || !/^\d+$/u.test(value)) {
    invalid(field, `${field} must be a positive integer.`);
  }
  return integer(Number(value), field, 1, max);
}

export function enumValue(value, field, allowed) {
  if (!allowed.includes(value)) {
    invalid(field, `${field} must be one of: ${allowed.join(', ')}.`);
  }
  return value;
}

export function hexColor(value) {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/iu.test(value)) {
    invalid('color', 'color must be a hexadecimal color in #RRGGBB format.');
  }
  return value;
}

export function noteText(value) {
  if (typeof value !== 'string' || [...value].length > 500) {
    invalid('note', 'note must be a string of at most 500 characters.');
  }
  return value;
}

function isoTimestamp(value, field) {
  const pattern = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.(\d+))?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/u;
  const match = typeof value === 'string' && pattern.exec(value);
  const instant = new Date(match ? value : NaN);
  if (!Number.isFinite(instant.getTime())) {
    invalid(field, `${field} must be an ISO 8601 timestamp with a timezone.`);
  }

  const date = new Date(`${match[1]}T00:00:00.000Z`);
  const timestamp = instant.toISOString();
  if (date.toISOString().slice(0, 10) !== match[1] || timestamp.length !== 24) {
    invalid(field, `${field} must be a valid calendar timestamp.`);
  }
  return { timestamp, fraction: match[2] ?? '' };
}

export function sessionTimes(body) {
  const start = isoTimestamp(body.startedAt, 'startedAt');
  const end = isoTimestamp(body.endedAt, 'endedAt');
  // Date truncates sub-millisecond digits, so break ties at the input precision.
  const digits = Math.max(start.fraction.length, end.fraction.length);
  if (end.timestamp < start.timestamp || (end.timestamp === start.timestamp
    && end.fraction.padEnd(digits, '0') < start.fraction.padEnd(digits, '0'))) {
    invalid('endedAt', 'endedAt must be on or after startedAt.');
  }
  return { startedAt: start.timestamp, endedAt: end.timestamp };
}
