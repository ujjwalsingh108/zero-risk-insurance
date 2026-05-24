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

function pickFirst(source: Record<string, unknown> | null | undefined, keys: string[]): unknown {
  if (!source) return undefined;

  for (const key of keys) {
    if (key in source && source[key] !== undefined && source[key] !== null) {
      return source[key];
    }
  }

  return undefined;
}

function toRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
}

function parseDecimalObject(value: Record<string, unknown>): number | null {
  const sign = typeof value.s === 'number' ? value.s : null;
  const exponent = typeof value.e === 'number' ? value.e : null;
  const digitsRaw = Array.isArray(value.d) ? value.d : null;

  if (!sign || exponent === null || !digitsRaw || digitsRaw.length === 0) {
    return null;
  }

  const digits = digitsRaw
    .map((chunk, index) => {
      if (typeof chunk !== 'number' || !Number.isFinite(chunk)) return '';
      const normalized = String(Math.trunc(Math.abs(chunk)));
      return index === 0 ? normalized : normalized.padStart(7, '0');
    })
    .join('');

  if (!digits) return null;

  const pointIndex = exponent + 1;
  let normalizedNumber: string;

  if (pointIndex >= digits.length) {
    normalizedNumber = digits + '0'.repeat(pointIndex - digits.length);
  } else if (pointIndex > 0) {
    normalizedNumber = `${digits.slice(0, pointIndex)}.${digits.slice(pointIndex)}`;
  } else {
    normalizedNumber = `0.${'0'.repeat(Math.abs(pointIndex))}${digits}`;
  }

  const parsed = Number(`${sign < 0 ? '-' : ''}${normalizedNumber}`);
  return Number.isFinite(parsed) ? parsed : null;
}

function pickFromContainers(record: Record<string, unknown>, keys: string[]): unknown {
  const containers: Array<Record<string, unknown>> = [record];
  const nestedCandidates = [record.data, record.attributes, record.dataValues, record.policy, record.item];

  for (const candidate of nestedCandidates) {
    const nested = toRecord(candidate);
    if (nested) containers.push(nested);
  }

  for (const container of containers) {
    const found = pickFirst(container, keys);
    if (found !== undefined && found !== null) return found;
  }

  return undefined;
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

function normalizePolicyRecord(raw: unknown): Policy {
  const record = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const holderRaw = (pickFromContainers(record, ['holder', 'policyHolder', 'policy_holder', 'holder_details']) ?? {}) as Record<string, unknown>;

  const holderIdFromRecord = pickFromContainers(record, ['holderId', 'holder_id', 'holderID']);
  const holderId = asString(
    holderIdFromRecord
      ?? pickFirst(holderRaw, ['id', 'holderId', 'holder_id'])
      ?? '',
  );

  return {
    id: asString(pickFromContainers(record, ['id', '_id']), ''),
    policyNumber: asString(pickFromContainers(record, ['policyNumber', 'policy_number', 'number', 'policyNo']), ''),
    type: asString(pickFromContainers(record, ['type', 'policyType', 'policy_type']), 'AUTO') as Policy['type'],
    status: asString(pickFromContainers(record, ['status', 'policyStatus', 'policy_status']), 'PENDING') as Policy['status'],
    premiumAmount: toNumber(pickFromContainers(record, ['premiumAmount', 'premium_amount', 'premiumamount', 'premium'])),
    coverageAmount: toNumber(pickFromContainers(record, ['coverageAmount', 'coverage_amount', 'coverageamount', 'coverage', 'sumInsured', 'sum_insured'])),
    startDate: asString(pickFromContainers(record, ['startDate', 'start_date']), ''),
    endDate: asString(pickFromContainers(record, ['endDate', 'end_date']), ''),
    notes: asString(pickFromContainers(record, ['notes', 'note']), '') || null,
    holderId,
    createdAt: asString(pickFromContainers(record, ['createdAt', 'created_at']), ''),
    updatedAt: asString(pickFromContainers(record, ['updatedAt', 'updated_at']), ''),
    holder: {
      id: asString(pickFirst(holderRaw, ['id', '_id']), holderId),
      email: asString(pickFirst(holderRaw, ['email', 'mail']), ''),
      firstName: asString(pickFirst(holderRaw, ['firstName', 'first_name']), ''),
      lastName: asString(pickFirst(holderRaw, ['lastName', 'last_name']), ''),
    },
  };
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
  const response = await request<unknown[]>(`/policies${query}`);
  const normalized = response.map(normalizePolicyRecord);

  if (import.meta.env.DEV && response.length > 0) {
    const firstRaw = response[0] as Record<string, unknown>;
    // eslint-disable-next-line no-console
    console.debug('[policies] raw first record', firstRaw);
    // eslint-disable-next-line no-console
    console.debug('[policies] normalized first record', normalized[0]);
  }

  return normalized;
}

export async function fetchPolicyById(policyId: string): Promise<Policy> {
  const response = await request<unknown>(`/policies/${policyId}`);
  return normalizePolicyRecord(response);
}

export async function createPolicy(payload: CreatePolicyPayload): Promise<Policy> {
  const response = await request<unknown>(
    '/policies',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
  return normalizePolicyRecord(response);
}

export async function updatePolicy(policyId: string, payload: UpdatePolicyPayload): Promise<Policy> {
  const response = await request<unknown>(
    `/policies/${policyId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return normalizePolicyRecord(response);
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

export function toNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().replace(/,/g, '').replace(/[^\d.-]/g, '');
    if (!normalized) return 0;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (value && typeof value === 'object') {
    const decimalPayload = value as Record<string, unknown>;

    const decimalObjectValue = parseDecimalObject(decimalPayload);
    if (decimalObjectValue !== null) {
      return decimalObjectValue;
    }

    if ('$numberDecimal' in decimalPayload) {
      return toNumber(decimalPayload.$numberDecimal);
    }

    if ('value' in decimalPayload) {
      return toNumber(decimalPayload.value);
    }

    if ('amount' in decimalPayload) {
      return toNumber(decimalPayload.amount);
    }

    if ('premiumAmount' in decimalPayload) {
      return toNumber(decimalPayload.premiumAmount);
    }

    if ('coverageAmount' in decimalPayload) {
      return toNumber(decimalPayload.coverageAmount);
    }

    for (const nested of Object.values(decimalPayload)) {
      if (nested && typeof nested === 'object') {
        const parsedNested = toNumber(nested);
        if (parsedNested !== 0) return parsedNested;
      }
      if (typeof nested === 'string' || typeof nested === 'number') {
        const parsedPrimitive = toNumber(nested);
        if (parsedPrimitive !== 0) return parsedPrimitive;
      }
    }

    const asText = String(value);
    if (asText !== '[object Object]') {
      return toNumber(asText);
    }
  }

  return 0;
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
