import type {
  AuthResponse,
  Client,
  ClientType,
  CountryCode,
  KycStatus,
  Policy,
  PolicyStatus,
  RiskRating,
  SendOtpPayload,
  User,
  VerifyOtpPayload,
} from './types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';

const ACCESS_TOKEN_KEY = 'zr_access_token';
const REFRESH_TOKEN_KEY = 'zr_refresh_token';
const USER_KEY = 'zr_user';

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

async function request<T>(path: string, init?: RequestInit, authRequired = true): Promise<T> {
  const headers = new Headers(init?.headers ?? {});
  headers.set('Content-Type', 'application/json');

  if (authRequired) {
    const token = getAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload: unknown = isJson ? await response.json() : undefined;

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(payload, `Request failed with status ${response.status}`),
      response.status,
      payload,
    );
  }

  return payload as T;
}

function makeQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function setAuthSession(data: AuthResponse): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
}

export function clearAuthSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>(
    '/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
    false,
  );
}

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  return request<AuthResponse>(
    '/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    false,
  );
}

export async function fetchCountryCodes(): Promise<CountryCode[]> {
  return request<CountryCode[]>('/country-codes', undefined, false);
}

export async function sendOtp(payload: SendOtpPayload): Promise<{ message: string }> {
  return request<{ message: string }>(
    '/auth/otp/send',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    false,
  );
}

export async function verifyOtp(payload: VerifyOtpPayload): Promise<{ message: string }> {
  return request<{ message: string }>(
    '/auth/otp/verify',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    false,
  );
}

export async function fetchUsers(): Promise<User[]> {
  return request<User[]>('/users');
}

export async function fetchPolicies(status?: PolicyStatus): Promise<Policy[]> {
  const query = makeQuery({ status });
  return request<Policy[]>(`/policies${query}`);
}

export interface ClientFilters {
  clientType?: ClientType;
  kycStatus?: KycStatus;
  riskRating?: RiskRating;
  isActive?: boolean;
}

export async function fetchClients(filters: ClientFilters = {}): Promise<Client[]> {
  const query = makeQuery({
    clientType: filters.clientType,
    kycStatus: filters.kycStatus,
    riskRating: filters.riskRating,
    isActive: filters.isActive === undefined ? undefined : String(filters.isActive),
  });
  return request<Client[]>(`/clients${query}`);
}

export function toNumber(value: number | string): number {
  if (typeof value === 'number') return value;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}
