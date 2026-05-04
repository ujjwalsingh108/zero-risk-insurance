import type {
  AuthResponse,
  Client,
  ClientDocument,
  ClientDocumentAlert,
  ClientDocumentVerification,
  ClientKycRecord,
  ClientStatus,
  ClientType,
  CountryCode,
  CreateClientDocumentPayload,
  CreateClientPayload,
  CreateClientKycRecordPayload,
  CreateDocumentAlertPayload,
  CreateDocumentTypePayload,
  CreateDocumentVerificationPayload,
  CreateRiskFactorPayload,
  DocumentType,
  KycActionPayload,
  KycActionResponse,
  KycStatus,
  Policy,
  PolicyStatus,
  RiskFactor,
  RiskRating,
  SendOtpPayload,
  UpdateClientDocumentPayload,
  UpdateClientKycRecordPayload,
  UpdateClientPayload,
  UpdateDocumentAlertPayload,
  UpdateDocumentTypePayload,
  UpdateRiskFactorPayload,
  User,
  VerifyOtpPayload,
  WorkflowPayload,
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
  status?: ClientStatus;
  riskLevel?: RiskRating;
  assignedAgentId?: string;
  organizationId?: string;
  kycStatus?: KycStatus;
}

export async function fetchClients(filters: ClientFilters = {}): Promise<Client[]> {
  const query = makeQuery({
    clientType: filters.clientType,
    status: filters.status,
    riskLevel: filters.riskLevel,
    assignedAgentId: filters.assignedAgentId,
    organizationId: filters.organizationId,
    kycStatus: filters.kycStatus,
  });
  return request<Client[]>(`/clients${query}`);
}

export async function fetchClientById(clientId: string): Promise<Client> {
  return request<Client>(`/clients/${clientId}`);
}

export async function createClient(payload: CreateClientPayload): Promise<Client> {
  return request<Client>(
    '/clients',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function updateClient(clientId: string, payload: UpdateClientPayload): Promise<Client> {
  return request<Client>(
    `/clients/${clientId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteClient(clientId: string): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/clients/${clientId}`,
    {
      method: 'DELETE',
    },
  );
}

export async function linkKycDocument(clientId: string, kycId: string, documentId: string): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/clients/${clientId}/kyc-records/${kycId}/document-links`,
    {
      method: 'POST',
      body: JSON.stringify({ documentId }),
    },
  );
}

export async function createRiskFactor(payload: CreateRiskFactorPayload): Promise<RiskFactor> {
  return request<RiskFactor>(
    '/risk-factors',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchRiskFactors(): Promise<RiskFactor[]> {
  return request<RiskFactor[]>('/risk-factors');
}

export async function fetchRiskFactorById(id: string): Promise<RiskFactor> {
  return request<RiskFactor>(`/risk-factors/${id}`);
}

export async function updateRiskFactor(id: string, payload: UpdateRiskFactorPayload): Promise<RiskFactor> {
  return request<RiskFactor>(
    `/risk-factors/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteRiskFactor(id: string): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/risk-factors/${id}`,
    {
      method: 'DELETE',
    },
  );
}

export async function createDocumentType(payload: CreateDocumentTypePayload): Promise<DocumentType> {
  return request<DocumentType>(
    '/document-types',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchDocumentTypes(category?: string): Promise<DocumentType[]> {
  const query = makeQuery({ category });
  return request<DocumentType[]>(`/document-types${query}`);
}

export async function fetchDocumentTypeById(id: string): Promise<DocumentType> {
  return request<DocumentType>(`/document-types/${id}`);
}

export async function updateDocumentType(id: string, payload: UpdateDocumentTypePayload): Promise<DocumentType> {
  return request<DocumentType>(
    `/document-types/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteDocumentType(id: string): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/document-types/${id}`,
    {
      method: 'DELETE',
    },
  );
}

export async function createClientKycRecord(clientId: string, payload: CreateClientKycRecordPayload): Promise<ClientKycRecord> {
  return request<ClientKycRecord>(
    `/clients/${clientId}/kyc-records`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchClientKycRecords(clientId: string): Promise<ClientKycRecord[]> {
  return request<ClientKycRecord[]>(`/clients/${clientId}/kyc-records`);
}

export async function fetchClientKycRecordById(clientId: string, kycId: string): Promise<ClientKycRecord> {
  return request<ClientKycRecord>(`/clients/${clientId}/kyc-records/${kycId}`);
}

export async function updateClientKycRecord(clientId: string, kycId: string, payload: UpdateClientKycRecordPayload): Promise<ClientKycRecord> {
  return request<ClientKycRecord>(
    `/clients/${clientId}/kyc-records/${kycId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteClientKycRecord(clientId: string, kycId: string): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/clients/${clientId}/kyc-records/${kycId}`,
    {
      method: 'DELETE',
    },
  );
}

export async function createClientDocument(clientId: string, payload: CreateClientDocumentPayload): Promise<ClientDocument> {
  return request<ClientDocument>(
    `/clients/${clientId}/documents`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchClientDocuments(clientId: string): Promise<ClientDocument[]> {
  return request<ClientDocument[]>(`/clients/${clientId}/documents`);
}

export async function fetchClientDocumentById(clientId: string, documentId: string): Promise<ClientDocument> {
  return request<ClientDocument>(`/clients/${clientId}/documents/${documentId}`);
}

export async function updateClientDocument(clientId: string, documentId: string, payload: UpdateClientDocumentPayload): Promise<ClientDocument> {
  return request<ClientDocument>(
    `/clients/${clientId}/documents/${documentId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deleteClientDocument(clientId: string, documentId: string): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/clients/${clientId}/documents/${documentId}`,
    {
      method: 'DELETE',
    },
  );
}

export async function createDocumentVerification(clientId: string, documentId: string, payload: CreateDocumentVerificationPayload): Promise<ClientDocumentVerification> {
  return request<ClientDocumentVerification>(
    `/clients/${clientId}/documents/${documentId}/verifications`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchDocumentVerifications(clientId: string, documentId: string): Promise<ClientDocumentVerification[]> {
  return request<ClientDocumentVerification[]>(`/clients/${clientId}/documents/${documentId}/verifications`);
}

export async function createDocumentAlert(clientId: string, documentId: string, payload: CreateDocumentAlertPayload): Promise<ClientDocumentAlert> {
  return request<ClientDocumentAlert>(
    `/clients/${clientId}/documents/${documentId}/alerts`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function updateDocumentAlert(clientId: string, documentId: string, alertId: string, payload: UpdateDocumentAlertPayload): Promise<ClientDocumentAlert> {
  return request<ClientDocumentAlert>(
    `/clients/${clientId}/documents/${documentId}/alerts/${alertId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export function toNumber(value: number | string): number {
  if (typeof value === 'number') return value;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export async function updateClientWorkflow(clientId: string, payload: WorkflowPayload): Promise<Client> {
  return request<Client>(
    `/clients/${clientId}/workflow`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function createKycAction(clientId: string, payload: KycActionPayload): Promise<KycActionResponse> {
  return request<KycActionResponse>(
    `/clients/${clientId}/kyc-actions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}
