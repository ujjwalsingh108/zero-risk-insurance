import type {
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
  CreatePolicyPayload,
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
  UpdatePolicyPayload,
  UpdateRiskFactorPayload,
  VerifyOtpPayload,
  WorkflowPayload,
} from './types';
import { apiRequest, makeQuery } from './client';
export {
  createUser,
  deactivateUser,
  fetchUsers,
  restoreUser,
  updateUser,
} from './users';
export { ApiError } from './client';
export { clearAuthSession, getAccessToken, login, register, setAuthSession } from './auth';

async function request<T>(path: string, init?: RequestInit, authRequired = true): Promise<T> {
  return apiRequest<T>(path, {
    ...init,
    authRequired,
  });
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

export async function fetchPolicies(status?: PolicyStatus): Promise<Policy[]> {
  const query = makeQuery({ status });
  return request<Policy[]>(`/policies${query}`);
}

export async function fetchPolicyById(policyId: string): Promise<Policy> {
  return request<Policy>(`/policies/${policyId}`);
}

export async function createPolicy(payload: CreatePolicyPayload): Promise<Policy> {
  return request<Policy>(
    '/policies',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function updatePolicy(policyId: string, payload: UpdatePolicyPayload): Promise<Policy> {
  return request<Policy>(
    `/policies/${policyId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function deletePolicy(policyId: string): Promise<{ message: string }> {
  return request<{ message: string }>(
    `/policies/${policyId}`,
    {
      method: 'DELETE',
    },
  );
}

export interface ClientFilters {
  clientType?: ClientType;
  status?: ClientStatus;
  riskLevel?: RiskRating;
  assignedAgentId?: string;
  organizationId?: string;
  kycStatus?: KycStatus;
  limit?: number;
  offset?: number;
}

export async function fetchClients(filters: ClientFilters = {}): Promise<Client[]> {
  const query = makeQuery({
    clientType: filters.clientType,
    status: filters.status,
    riskLevel: filters.riskLevel,
    assignedAgentId: filters.assignedAgentId,
    organizationId: filters.organizationId,
    kycStatus: filters.kycStatus,
    limit: typeof filters.limit === 'number' ? String(filters.limit) : undefined,
    offset: typeof filters.offset === 'number' ? String(filters.offset) : undefined,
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
