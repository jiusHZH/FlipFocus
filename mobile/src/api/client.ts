export const DEFAULT_API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000/api';

let baseUrl = DEFAULT_API_URL.replace(/\/$/, '');
let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

interface ErrorPayload {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status = 0, code = 'NETWORK_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function setApiBaseUrl(value: string) {
  baseUrl = value.replace(/\/$/, '');
}

export function getApiBaseUrl() {
  return baseUrl;
}

export function setAuthToken(value: string | null) {
  authToken = value;
}

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && authToken) headers.Authorization = `Bearer ${authToken}`;

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let payload: (T & ErrorPayload) | null = null;
    if (text) {
      try {
        payload = JSON.parse(text) as T & ErrorPayload;
      } catch {
        throw new ApiError('The server returned an invalid JSON response.', response.status, 'INVALID_RESPONSE');
      }
    }

    if (!response.ok) {
      if (response.status === 401 && auth) unauthorizedHandler?.();
      throw new ApiError(
        payload?.error?.message || `Request failed with status ${response.status}.`,
        response.status,
        payload?.error?.code || 'HTTP_ERROR',
        payload?.error?.details,
      );
    }
    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(`Cannot reach the FlipFocus API at ${baseUrl}. Check the server and API address.`);
  }
}
