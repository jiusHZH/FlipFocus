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
  if (email.length > 254 || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(email)) {
    invalid('email', 'email must be a valid email address.');
  }
  return email;
}

export function passwordText(value) {
  if (typeof value !== 'string' || [...value].length < 6) {
    invalid('password', 'password must contain at least 6 characters.');
  }
  return value;
}
