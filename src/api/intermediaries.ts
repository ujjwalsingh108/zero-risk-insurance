import { apiRequest, makeQuery } from './client';
import type {
  CreateIntermediaryCommissionPayload,
  CreateIntermediaryLicensePayload,
  CreateIntermediaryPayload,
  CreatePortfolioTransferPayload,
  InsuranceBusinessClass,
  Intermediary,
  IntermediaryCommissionRate,
  IntermediaryCommissionStatement,
  IntermediaryLicense,
  IntermediaryPortfolioPolicy,
  IntermediaryPortfolioSummary,
  IntermediaryStatus,
  IntermediaryType,
  PolicyStatus,
  PortfolioTransferRecord,
  PortfolioTransferResponse,
  UpdateIntermediaryPayload,
  UpdateIntermediaryStatusPayload,
} from './types';

export interface IntermediaryDirectoryFilters {
  type?: IntermediaryType;
  status?: IntermediaryStatus;
  search?: string;
  region?: string;
}

export async function createIntermediary(payload: CreateIntermediaryPayload): Promise<Intermediary> {
  return apiRequest<Intermediary>(
    '/intermediaries',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchIntermediaries(filters: IntermediaryDirectoryFilters = {}): Promise<Intermediary[]> {
  const query = makeQuery({
    type: filters.type,
    status: filters.status,
    search: filters.search,
    region: filters.region,
  });
  return apiRequest<Intermediary[]>(`/intermediaries${query}`);
}

export async function fetchIntermediaryById(id: string): Promise<Intermediary> {
  return apiRequest<Intermediary>(`/intermediaries/${id}`);
}

export async function updateIntermediary(id: string, payload: UpdateIntermediaryPayload): Promise<Intermediary> {
  return apiRequest<Intermediary>(
    `/intermediaries/${id}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function updateIntermediaryStatus(id: string, payload: UpdateIntermediaryStatusPayload): Promise<Intermediary> {
  return apiRequest<Intermediary>(
    `/intermediaries/${id}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function createIntermediaryLicense(id: string, payload: CreateIntermediaryLicensePayload): Promise<IntermediaryLicense> {
  return apiRequest<IntermediaryLicense>(
    `/intermediaries/${id}/licenses`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchIntermediaryLicenses(id: string): Promise<IntermediaryLicense[]> {
  return apiRequest<IntermediaryLicense[]>(`/intermediaries/${id}/licenses`);
}

export async function createIntermediaryCommission(id: string, payload: CreateIntermediaryCommissionPayload): Promise<IntermediaryCommissionRate> {
  return apiRequest<IntermediaryCommissionRate>(
    `/intermediaries/${id}/commissions`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchIntermediaryActiveCommissions(id: string): Promise<IntermediaryCommissionRate[]> {
  return apiRequest<IntermediaryCommissionRate[]>(`/intermediaries/${id}/commissions/active`);
}

export async function fetchIntermediaryCommissionHistory(id: string, businessClass?: InsuranceBusinessClass): Promise<IntermediaryCommissionRate[]> {
  const query = makeQuery({ businessClass });
  return apiRequest<IntermediaryCommissionRate[]>(`/intermediaries/${id}/commissions/history${query}`);
}

export async function fetchIntermediaryPortfolioSummary(id: string): Promise<IntermediaryPortfolioSummary> {
  return apiRequest<IntermediaryPortfolioSummary>(`/intermediaries/${id}/portfolio/summary`);
}

export async function fetchIntermediaryPortfolioPolicies(id: string, filters: { status?: PolicyStatus; search?: string } = {}): Promise<IntermediaryPortfolioPolicy[]> {
  const query = makeQuery({ status: filters.status, search: filters.search });
  return apiRequest<IntermediaryPortfolioPolicy[]>(`/intermediaries/${id}/portfolio/policies${query}`);
}

export async function fetchIntermediaryCommissionReport(id: string): Promise<IntermediaryCommissionStatement> {
  return apiRequest<IntermediaryCommissionStatement>(`/intermediaries/${id}/reports/commissions`);
}

export async function createIntermediaryTransfer(payload: CreatePortfolioTransferPayload): Promise<PortfolioTransferResponse> {
  return apiRequest<PortfolioTransferResponse>(
    '/intermediaries/transfers',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchIntermediaryTransfers(filters: { sourceIntermediaryId?: string; targetIntermediaryId?: string } = {}): Promise<PortfolioTransferRecord[]> {
  const query = makeQuery({
    sourceIntermediaryId: filters.sourceIntermediaryId,
    targetIntermediaryId: filters.targetIntermediaryId,
  });
  return apiRequest<PortfolioTransferRecord[]>(`/intermediaries/transfers${query}`);
}

export async function fetchIntermediaryTransferById(id: string): Promise<PortfolioTransferRecord> {
  return apiRequest<PortfolioTransferRecord>(`/intermediaries/transfers/${id}`);
}
