import type { AuthResponse } from './types';
import { clearStoredSession, getAccessToken, getRefreshToken, setStoredSession } from '../auth/storage';

const env = import.meta.env as ImportMetaEnv & { REACT_APP_API_URL?: string };

export const API_BASE_URL = env.VITE_API_BASE_URL ?? env.REACT_APP_API_URL ?? 'http://localhost:3000/api/v1';

export interface GlobalApiError {
  statusCode: number;
  timestamp: string;
  path: string;
  method: string;
  message: string | string[];
  error: string;
}

export class ApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(message: string, status: number, payload?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

interface RequestOptions extends RequestInit {
  authRequired?: boolean;
  retryOnUnauthorized?: boolean;
}

let refreshPromise: Promise<string | null> | null = null;

function getErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;

  const message = (payload as { message?: unknown }).message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) {
    const joined = message.filter((x): x is string => typeof x === 'string').join(', ');
    if (joined) return joined;
  }

  return fallback;
}

async function parsePayload(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return undefined;

  try {
    return await response.json();
  } catch {
    return undefined;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  const payload = await parsePayload(response);

  if (!response.ok || !payload) {
    clearStoredSession();
    return null;
  }

  const authResponse = payload as AuthResponse;
  setStoredSession(authResponse);
  return authResponse.accessToken;
}

async function getRefreshedToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    authRequired = true,
    retryOnUnauthorized = true,
    headers: initHeaders,
    ...init
  } = options;

  const headers = new Headers(initHeaders ?? {});
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (authRequired) {
    const token = getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const payload = await parsePayload(response);

  if (response.status === 401 && authRequired && retryOnUnauthorized) {
    const refreshedToken = await getRefreshedToken();

    if (refreshedToken) {
      const retryHeaders = new Headers(initHeaders ?? {});
      if (!retryHeaders.has('Content-Type') && init.body) {
        retryHeaders.set('Content-Type', 'application/json');
      }
      retryHeaders.set('Authorization', `Bearer ${refreshedToken}`);

      const retryResponse = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers: retryHeaders,
      });

      const retryPayload = await parsePayload(retryResponse);
      if (!retryResponse.ok) {
        throw new ApiError(
          getErrorMessage(retryPayload, `Request failed with status ${retryResponse.status}`),
          retryResponse.status,
          retryPayload,
        );
      }

      return retryPayload as T;
    }

    throw new ApiError('Your session has expired. Please sign in again.', 401, payload);
  }

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(payload, `Request failed with status ${response.status}`),
      response.status,
      payload,
    );
  }

  return payload as T;
}

export function makeQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
