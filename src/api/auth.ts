import type { AuthResponse, User } from './types';
import { apiRequest } from './client';
import { clearStoredSession, getAccessToken, setStoredSession } from '../auth/storage';

interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
      authRequired: false,
      retryOnUnauthorized: false,
    },
  );

  setStoredSession(data);
  return data;
}

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>(
    '/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
      authRequired: false,
      retryOnUnauthorized: false,
    },
  );

  setStoredSession(data);
  return data;
}

export async function refresh(refreshToken: string): Promise<AuthResponse> {
  const data = await apiRequest<AuthResponse>(
    '/auth/refresh',
    {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
      authRequired: false,
      retryOnUnauthorized: false,
    },
  );

  setStoredSession(data);
  return data;
}

export async function fetchMe(): Promise<User> {
  return apiRequest<User>('/auth/me');
}

export async function logout(): Promise<{ message: string }> {
  if (!getAccessToken()) {
    clearStoredSession();
    return { message: 'Logged out locally' };
  }

  try {
    const response = await apiRequest<{ message: string }>('/auth/logout', {
      method: 'POST',
    });

    clearStoredSession();
    return response;
  } catch {
    clearStoredSession();
    return { message: 'Logged out locally' };
  }
}

export { getAccessToken, setStoredSession as setAuthSession, clearStoredSession as clearAuthSession };
