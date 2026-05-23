import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Drawer,
  Dropdown,
  Empty,
  Form,
  Grid,
  Input,
  Modal,
  Pagination,
  Row,
  Select,
  Skeleton,
  Space,
  Spin,
  Statistic,
  Steps,
  Table,
  Tabs,
  Tag,
  message,
  notification,
} from 'antd';
import type { MenuProps } from 'antd';
import type { Rule } from 'antd/es/form';
import type { ColumnsType } from 'antd/es/table';
import {
  EditOutlined,
  EyeOutlined,
  MinusCircleOutlined,
  MoreOutlined,
  PlusOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  SettingOutlined,
  StopOutlined,
  UserAddOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ApiError,
  createClient,
  createKycAction,
  fetchClientById,
  fetchClientDocuments,
  fetchClientKycRecords,
  fetchClients,
  updateClient,
  updateClientKycRecord,
  updateClientWorkflow,
} from '../../api';
import type {
  Client,
  ClientDocument,
  ClientKycRecord,
  ClientStatus,
  CreateClientPayload,
  KycActionPayload,
  RiskRating,
  UpdateClientPayload,
  WorkflowPayload,
} from '../../api/types';
import { InlineForbidden } from '../../auth/ProtectedRoute';

interface CRMClient {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  clientType: Client['clientType'];
  status: ClientStatus;
  kycStatus: Client['kycStatus'];
  riskRating: NonNullable<Client['riskRating']> | 'UNSPECIFIED';
  riskScore: number;
  isActive: boolean;
  companyName: string;
  occupation: string;
  city: string;
  country: string;
  source: string;
  organizationId: string;
  assignedAgentId: string;
  nextOfKinName: string;
  nextOfKinRelationship: string;
  createdAt: string;
  sourceChannel: 'Portal' | 'Broker' | 'Branch' | 'Campaign';
  lastInteraction: string;
}

interface ClientFormValues {
  organizationId?: string;
  assignedAgentId?: string;
  source: string;
  status: ClientStatus;
  riskScore?: number;
  firstName: string;
  middleName?: string;
  lastName: string;
  dob?: string;
  gender?: string;
  maritalStatus?: string;
  nationality?: string;
  email: string;
  phone: string;
  whatsapp?: string;
  alternatePhone?: string;
  website?: string;
  clientType: Client['clientType'];
  kycStatus: Client['kycStatus'];
  riskLevel: RiskRating;
  annualIncome?: number;
  employerName?: string;
  nicNumber?: string;
  passportNumber?: string;
  licenseNumber?: string;
  licenseExpiry?: string;
  // individual identity
  occupation?: string;
  // corporate details
  corporateName?: string;
  tradeName?: string;
  brn?: string;
  vatNumber?: string;
  incorporationDate?: string;
  legalStructure?: string;
  productsServices?: string;
  industry?: string;
  // address
  addressType?: string;
  addressLine1?: string;
  addressLine2?: string;
  addressLine3?: string;
  city?: string;
  country?: string;
  postalCode?: string;
  // next of kin
  nextOfKinName?: string;
  nextOfKinRelationship?: string;
  nextOfKinAddress?: string;
  nextOfKinPhone?: string;
  nextOfKinEmail?: string;
  // kyc
  kycRemarks?: string;
  kycRiskFlag?: 'NORMAL' | 'SUSPICIOUS';
  kycDocumentType?: string;
  kycDocumentUrl?: string;
  // documents
  documentType?: string;
  documentCategory?: string;
  documentFileName?: string;
  documentFileUrl?: string;
  documentMimeType?: string;
  documentFileSize?: number;
  documentIssueDate?: string;
  documentExpiryDate?: string;
  // risk factors
  riskFactorId?: string;
  riskFactorValue?: string;
  riskFactorScore?: number;
}

type DrawerMode = 'create' | 'edit' | 'view';
type PanelMode = 'view' | 'edit';

interface WorkflowRiskFactorRow {
  riskFactorId: string;
  value: string;
  score: number;
}

interface WorkflowRiskAssessmentRow {
  score: number;
  riskLevel: RiskRating;
  assessedAt: string;
  assessedBy: string;
}

interface WorkflowAgentAssignmentRow {
  agentId: string;
  assignedAt: string;
  isActive: boolean;
}

interface WorkflowFormValues {
  status: ClientStatus;
  source: string;
  organizationId: string;
  assignedAgentId: string;
  riskScore: number;
  riskLevel: RiskRating;
  riskFactorValues: WorkflowRiskFactorRow[];
  riskAssessments: WorkflowRiskAssessmentRow[];
  agentAssignments: WorkflowAgentAssignmentRow[];
}

interface KycDocumentRow {
  documentType: string;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  issueDate: string;
  expiryDate: string;
  uploadedBy: string;
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  isVerified: boolean;
}

interface KycFormValues {
  status: 'PENDING' | 'VERIFIED' | 'REJECTED';
  riskFlag: 'NORMAL' | 'SUSPICIOUS';
  remarks: string;
  verifiedBy?: string;
  verifiedAt?: string;
  documents: KycDocumentRow[];
}

const { useBreakpoint } = Grid;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const normalizeClientType = (value?: string | null): Client['clientType'] =>
  (value ?? '').trim().toUpperCase() === 'CORPORATE' ? 'CORPORATE' : 'INDIVIDUAL';

const normalizeClientStatus = (value?: string | null): ClientStatus => {
  const v = (value ?? '').trim().toUpperCase();
  if (v === 'INACTIVE') return 'INACTIVE';
  if (v === 'BLACKLISTED') return 'BLACKLISTED';
  return 'ACTIVE';
};

const normalizeKycStatus = (value?: string | null): Client['kycStatus'] => {
  const v = (value ?? '').trim().toUpperCase();
  if (v === 'VERIFIED') return 'VERIFIED';
  if (v === 'REJECTED') return 'REJECTED';
  return 'PENDING';
};

const normalizeRiskRating = (value?: string | null): CRMClient['riskRating'] => {
  const v = (value ?? '').trim().toUpperCase();
  if (v === 'LOW' || v === 'MEDIUM' || v === 'HIGH') return v;
  return 'UNSPECIFIED';
};

const normalizeRiskLevel = (value?: string | null): RiskRating => {
  const v = (value ?? '').trim().toUpperCase();
  if (v === 'MEDIUM') return 'MEDIUM';
  if (v === 'HIGH') return 'HIGH';
  return 'LOW';
};

const normalizeRiskFlag = (value?: string | null): 'NORMAL' | 'SUSPICIOUS' => {
  if ((value ?? '').trim().toUpperCase() === 'SUSPICIOUS') return 'SUSPICIOUS';
  return 'NORMAL';
};

const normalizeAddressType = (value?: string | null): 'REGISTERED' | 'BUSINESS' | 'CORRESPONDENCE' => {
  const v = (value ?? '').trim().toUpperCase();
  if (v === 'BUSINESS') return 'BUSINESS';
  if (v === 'CORRESPONDENCE') return 'CORRESPONDENCE';
  return 'REGISTERED';
};

const normalizeRelationshipType = (value?: string | null): string =>
  (value ?? '').trim().toUpperCase().replace(/[-\s]+/g, '_');

const toFormValuesFromClient = (client: Client): ClientFormValues => {
  const primaryContact = client.contacts?.find((x) => x.isPrimary) ?? client.contacts?.[0];
  const primaryAddress = client.addresses?.[0];
  const nextOfKin = client.relationships?.find((x) => normalizeRelationshipType(x.type) === 'NEXT_OF_KIN')
    ?? client.relationships?.[0];
  const kycRecord = client.kycRecords?.[0];
  const kycDoc = kycRecord?.documents?.[0];
  const riskAssessment = client.riskAssessments?.[0];
  const riskFactor = client.riskFactorValues?.[0];
  const document = client.documents?.[0];

  return {
    ...emptyFormDefaults,
    organizationId: client.organizationId || '',
    assignedAgentId: client.assignedAgentId || client.agentAssignments?.[0]?.agentId || '',
    source: client.source || 'Website',
    status: normalizeClientStatus(client.status),
    riskScore: client.riskScore ?? 0,
    firstName: client.individualDetails?.firstName || client.firstName || '',
    middleName: client.individualDetails?.middleName || '',
    lastName: client.individualDetails?.lastName || client.lastName || '',
    dob: client.individualDetails?.dob ? String(client.individualDetails.dob).slice(0, 10) : '',
    gender: client.individualDetails?.gender ? String(client.individualDetails.gender).toUpperCase() : '',
    maritalStatus: client.individualDetails?.maritalStatus ? String(client.individualDetails.maritalStatus).toUpperCase() : '',
    nationality: client.individualDetails?.nationality || 'Mauritian',
    email: primaryContact?.email || client.email || '',
    phone: primaryContact?.phone || client.phone || '',
    whatsapp: primaryContact?.whatsapp || '',
    alternatePhone: primaryContact?.alternatePhone || client.alternatePhone || '',
    website: primaryContact?.website || '',
    clientType: normalizeClientType(client.clientType),
    kycStatus: normalizeKycStatus(kycRecord?.status ?? client.kycStatus),
    riskLevel: normalizeRiskLevel(client.riskLevel ?? riskAssessment?.riskLevel ?? client.riskRating),
    annualIncome: client.individualDetails?.annualIncome ?? 0,
    employerName: client.individualDetails?.employerName || '',
    nicNumber: client.individualDetails?.nicNumber || client.nicNo || '',
    passportNumber: client.individualDetails?.passportNumber || client.passportNo || '',
    licenseNumber: client.individualDetails?.licenseNumber || '',
    licenseExpiry: client.individualDetails?.licenseExpiry ? String(client.individualDetails.licenseExpiry).slice(0, 10) : '',
    occupation: client.individualDetails?.occupation || client.occupation || '',
    corporateName: client.corporateDetails?.corporateName || client.companyName || '',
    tradeName: client.corporateDetails?.tradeName || '',
    brn: client.corporateDetails?.brn || client.businessRegistrationNo || '',
    vatNumber: client.corporateDetails?.vatNumber || client.vatNo || '',
    incorporationDate: client.corporateDetails?.incorporationDate ? String(client.corporateDetails.incorporationDate).slice(0, 10) : '',
    legalStructure: client.corporateDetails?.legalStructure || '',
    productsServices: client.corporateDetails?.productsServices || '',
    industry: client.corporateDetails?.industry || client.industry || '',
    addressType: normalizeAddressType(primaryAddress?.addressType),
    addressLine1: primaryAddress?.line1 || client.addressLine1 || '',
    addressLine2: primaryAddress?.line2 || client.addressLine2 || '',
    addressLine3: primaryAddress?.line3 || '',
    city: primaryAddress?.city || client.city || 'Port Louis',
    country: primaryAddress?.country || client.country || 'Mauritius',
    postalCode: primaryAddress?.postalCode || client.postalCode || '',
    nextOfKinName: nextOfKin?.name || '',
    nextOfKinRelationship: nextOfKin?.relationship || '',
    nextOfKinAddress: nextOfKin?.address || '',
    nextOfKinPhone: nextOfKin?.phone || '',
    nextOfKinEmail: nextOfKin?.email || '',
    kycRemarks: kycRecord?.remarks || '',
    kycRiskFlag: normalizeRiskFlag(kycRecord?.riskFlag),
    kycDocumentType: kycDoc?.documentType || 'passport',
    kycDocumentUrl: kycDoc?.documentUrl || '',
    documentType: document?.documentType || 'passport',
    documentCategory: document?.category || 'KYC',
    documentFileName: document?.fileName || '',
    documentFileUrl: document?.fileUrl || '',
    documentMimeType: document?.mimeType || '',
    documentFileSize: document?.fileSize ?? 0,
    documentIssueDate: document?.issueDate ? String(document.issueDate).slice(0, 10) : '',
    documentExpiryDate: document?.expiryDate ? String(document.expiryDate).slice(0, 10) : '',
    riskFactorId: riskFactor?.riskFactorId || '',
    riskFactorValue: riskFactor?.value || '',
    riskFactorScore: riskFactor?.score ?? 0,
  };
};

const isIsoDate = (value?: string): boolean => {
  if (!value) return true;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.getTime());
};

const uuidRule = (label: string): Rule => ({
  validator: async (_rule: unknown, value?: string) => {
    if (!value) return;
    if (!UUID_REGEX.test(value.trim())) {
      throw new Error(`${label} must be a valid UUID`);
    }
  },
});

const isoDateRule = (label: string): Rule => ({
  validator: async (_rule: unknown, value?: string) => {
    if (!value) return;
    if (!isIsoDate(value)) {
      throw new Error(`${label} must be a valid date`);
    }
  },
});

const prettyDate = (value: unknown): string => {
  if (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date)) {
    return 'N/A';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return typeof value === 'string' || typeof value === 'number' ? String(value) : 'N/A';
  }

  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDisplayValue = (value: unknown): string | number => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value instanceof Date) return prettyDate(value);

  if (Array.isArray(value)) {
    const normalized = value
      .map((item) => (typeof item === 'string' || typeof item === 'number' ? String(item) : ''))
      .filter(Boolean);
    return normalized.length ? normalized.join(', ') : '—';
  }

  try {
    return JSON.stringify(value);
  } catch {
    return '—';
  }
};

const toSafeDocumentList = (value: unknown): ClientDocument[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is ClientDocument => typeof item === 'object' && item !== null);
};

const toSafeAlertList = (value: unknown): Array<{ id?: string; alertType?: string; alertDate?: string; isResolved?: boolean }> => {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is { id?: string; alertType?: string; alertDate?: string; isResolved?: boolean } => (
    typeof item === 'object' && item !== null
  ));
};

const optionalText = (value?: string | null): string | undefined => {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
};

const toTitleCase = (value: string) =>
  value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());

const humanizeFieldPath = (path: string): string => {
  const segments = path.split('.').filter(Boolean);
  const normalized = segments.filter((seg) => !/^\d+$/.test(seg));
  const field = normalized[normalized.length - 1] ?? path;

  if (normalized.includes('relationships') && field === 'email') return 'Next of kin email address';
  if (normalized.includes('addresses') && field === 'state') return 'State';

  return toTitleCase(field);
};

const normalizeSaveErrorMessages = (error: unknown): string[] => {
  const rawMessage = error instanceof ApiError || error instanceof Error
    ? error.message
    : 'We could not save the profile right now.';

  const entries = rawMessage
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (!entries.length) return ['We could not save the profile right now.'];

  return entries.map((entry) => {
    const isoMatch = entry.match(/^(.*?)\s+must be a valid ISO 8601 date string$/i);
    if (isoMatch) {
      return `${humanizeFieldPath(isoMatch[1].trim())} must be a valid date (YYYY-MM-DD).`;
    }

    const emailMatch = entry.match(/^(.*?)\s+must be an email$/i);
    if (emailMatch) {
      return `${humanizeFieldPath(emailMatch[1].trim())} is not a valid email address.`;
    }

    const notAllowedMatch = entry.match(/^(.*?)\.property\s+([a-zA-Z0-9_]+)\s+should not exist$/i);
    if (notAllowedMatch) {
      return `${toTitleCase(notAllowedMatch[2])} is not expected for this profile type. Leave it blank and try again.`;
    }

    const genericFieldMatch = entry.match(/^(.*?)\s+must\s+/i);
    if (genericFieldMatch) {
      return `${humanizeFieldPath(genericFieldMatch[1].trim())}: ${entry.slice(genericFieldMatch[1].length).trim()}`;
    }

    return entry;
  });
};

const readStringField = (value: unknown): string => (typeof value === 'string' ? value : '');
const readNumberField = (value: unknown): number => (typeof value === 'number' ? value : 0);
const readBooleanField = (value: unknown): boolean => (typeof value === 'boolean' ? value : false);
const toIsoStringOrUndefined = (value?: string): string | undefined => {
  const normalized = value?.trim();
  if (!normalized) return undefined;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return undefined;

  return parsed.toISOString();
};

const toCRMClient = (client: Client): CRMClient => {
  const firstName = client.individualDetails?.firstName?.trim() ?? client.firstName?.trim() ?? '';
  const lastName = client.individualDetails?.lastName?.trim() ?? client.lastName?.trim() ?? '';
  const primaryContact = client.contacts?.find((x) => x.isPrimary) ?? client.contacts?.[0];
  const primaryAddress = client.addresses?.[0];
  const nextOfKin = client.relationships?.find((x) => normalizeRelationshipType(x.type) === 'NEXT_OF_KIN') ?? client.relationships?.[0];
  const status = normalizeClientStatus(client.status ?? (client.isActive ? 'ACTIVE' : 'INACTIVE'));
  const riskLevel = normalizeRiskRating(client.riskLevel ?? client.riskRating);
  const fallbackName = `${firstName} ${lastName}`.trim() || client.email || 'Unknown Client';

  return {
    id: client.id,
    fullName: fallbackName,
    email: primaryContact?.email || client.email || 'not-provided@zr.mu',
    phone: primaryContact?.phone || client.phone || 'Not provided',
    clientType: normalizeClientType(client.clientType),
    status,
    kycStatus: normalizeKycStatus(client.kycRecords?.[0]?.status ?? client.kycStatus),
    riskRating: riskLevel,
    riskScore: client.riskScore ?? 0,
    isActive: status === 'ACTIVE',
    companyName: client.corporateDetails?.corporateName || client.companyName || 'Independent',
    occupation: client.individualDetails?.occupation || client.occupation || 'Not specified',
    city: primaryAddress?.city || client.city || 'Port Louis',
    country: primaryAddress?.country || client.country || 'Mauritius',
    source: client.source || 'Website',
    organizationId: client.organizationId || '',
    assignedAgentId: client.assignedAgentId || client.agentAssignments?.[0]?.agentId || '',
    nextOfKinName: nextOfKin?.name || '',
    nextOfKinRelationship: nextOfKin?.relationship || '',
    createdAt: client.createdAt,
    sourceChannel: ['Portal', 'Broker', 'Branch', 'Campaign'][Math.abs(client.id.charCodeAt(0) % 4)] as CRMClient['sourceChannel'],
    lastInteraction: client.updatedAt || client.createdAt,
  };
};

const sortClientsByCreatedAtDesc = (items: CRMClient[]): CRMClient[] => (
  [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
);

interface CRMServerFilterShape {
  clientType?: Client['clientType'];
  status?: ClientStatus;
  riskLevel?: RiskRating;
  assignedAgentId?: string;
  organizationId?: string;
  kycStatus?: Client['kycStatus'];
}

const normalizeStringForMatch = (value?: string) => (value ?? '').trim().toLowerCase();

const matchesServerFilters = (client: CRMClient, filters?: CRMServerFilterShape): boolean => {
  if (!filters) return true;
  if (filters.clientType && client.clientType !== filters.clientType) return false;
  if (filters.status && client.status !== filters.status) return false;
  if (filters.riskLevel && client.riskRating !== filters.riskLevel) return false;
  if (filters.kycStatus && client.kycStatus !== filters.kycStatus) return false;

  const organizationFilter = normalizeStringForMatch(filters.organizationId);
  if (organizationFilter && !normalizeStringForMatch(client.organizationId).includes(organizationFilter)) return false;

  const assignedAgentFilter = normalizeStringForMatch(filters.assignedAgentId);
  if (assignedAgentFilter && !normalizeStringForMatch(client.assignedAgentId).includes(assignedAgentFilter)) return false;

  return true;
};

const emptyFormDefaults: ClientFormValues = {
  organizationId: '',
  assignedAgentId: '',
  source: 'Website',
  status: 'ACTIVE',
  riskScore: 0,
  firstName: '',
  middleName: '',
  lastName: '',
  dob: '',
  gender: '',
  maritalStatus: '',
  nationality: 'Mauritian',
  email: '',
  phone: '',
  whatsapp: '',
  alternatePhone: '',
  website: '',
  clientType: 'INDIVIDUAL',
  kycStatus: 'PENDING',
  riskLevel: 'LOW',
  annualIncome: 0,
  employerName: '',
  nicNumber: '',
  passportNumber: '',
  licenseNumber: '',
  licenseExpiry: '',
  occupation: '',
  corporateName: '',
  tradeName: '',
  brn: '',
  vatNumber: '',
  incorporationDate: '',
  legalStructure: '',
  productsServices: '',
  industry: '',
  addressType: 'REGISTERED',
  addressLine1: '',
  addressLine2: '',
  addressLine3: '',
  city: 'Port Louis',
  country: 'Mauritius',
  postalCode: '',
  nextOfKinName: '',
  nextOfKinRelationship: '',
  nextOfKinAddress: '',
  nextOfKinPhone: '',
  nextOfKinEmail: '',
  kycRemarks: '',
  kycRiskFlag: 'NORMAL',
  kycDocumentType: 'passport',
  kycDocumentUrl: '',
  documentType: 'passport',
  documentCategory: 'KYC',
  documentFileName: '',
  documentFileUrl: '',
  documentMimeType: '',
  documentFileSize: 0,
  documentIssueDate: '',
  documentExpiryDate: '',
  riskFactorId: '',
  riskFactorValue: '',
  riskFactorScore: 0,
};

const FormSection: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <section className="crm-form-section">
    <div className="crm-form-section-head">
      <h4>{title}</h4>
      <p>{subtitle}</p>
    </div>
    <Row gutter={[12, 8]}>{children}</Row>
  </section>
);

const ViewField: React.FC<{ label: string; value?: unknown; full?: boolean }> = ({ label, value, full }) => {
  const displayValue = formatDisplayValue(value);
  const isEmpty = displayValue === '—';

  return (
    <div className={`crm-vf${full ? ' crm-vf-full' : ''}`}>
      <span className="crm-vf-label">{label}</span>
      <span className={`crm-vf-value${isEmpty ? ' crm-vf-empty' : ''}`}>{displayValue}</span>
    </div>
  );
};

class TabErrorBoundary extends React.Component<
  { tabLabel: string; children: React.ReactNode },
  { hasError: boolean; message?: string }
> {
  constructor(props: { tabLabel: string; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: undefined };
  }

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: unknown) {
    // Keep UI stable and log details for debugging without blanking the drawer.
    console.error('CRM tab render error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Alert
          type="error"
          showIcon
          message={`${this.props.tabLabel} view failed to render`}
          description={this.state.message || 'Please refresh and try again.'}
        />
      );
    }

    return this.props.children;
  }
}

const ProfileSection: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <div className="crm-profile-section">
    <div className="crm-profile-section-head">
      <h4>{title}</h4>
      <p>{subtitle}</p>
    </div>
    <div className="crm-profile-grid">{children}</div>
  </div>
);

const WorkflowReadOnlyView: React.FC<{ values: ClientFormValues; activeClient: CRMClient }> = ({ values, activeClient }) => (
  <div className="crm-profile-view">
    <ProfileSection title="Account Status" subtitle="Current lifecycle, source, and assignment metadata">
      <ViewField label="Client Status" value={activeClient.status} />
      <ViewField label="Acquisition Source" value={values.source} />
      <ViewField label="Organization ID" value={values.organizationId} />
      <ViewField label="Assigned Agent ID" value={values.assignedAgentId} />
    </ProfileSection>

    <ProfileSection title="Risk Profile" subtitle="Current risk posture for underwriting and monitoring">
      <ViewField label="Risk Level" value={values.riskLevel} />
      <ViewField label="Risk Score" value={typeof values.riskScore === 'number' ? values.riskScore : undefined} />
      <ViewField label="Risk Factor ID" value={values.riskFactorId} />
      <ViewField label="Risk Factor Value" value={values.riskFactorValue} />
      <ViewField label="Risk Factor Score" value={values.riskFactorScore} />
    </ProfileSection>
  </div>
);

const KycReadOnlyView: React.FC<{ values: ClientFormValues; documents: ClientDocument[] }> = ({ values, documents }) => {
  const safeDocuments = toSafeDocumentList(documents);
  const kycDocuments = safeDocuments.filter((doc) => (doc?.category ?? '').toUpperCase() === 'KYC');

  return (
    <div className="crm-profile-view">
      <ProfileSection title="KYC Decision" subtitle="Latest KYC status, flags, and reviewer context">
        <ViewField label="Status" value={values.kycStatus} />
        <ViewField label="Risk Flag" value={values.kycRiskFlag} />
        <ViewField label="Remarks" value={values.kycRemarks} full />
      </ProfileSection>

      <ProfileSection title="Supporting KYC Documents" subtitle="Documents currently associated with KYC verification">
        {kycDocuments.length === 0 ? (
          <ViewField label="Documents" value="No KYC documents available" full />
        ) : (
          <div className="crm-vf crm-vf-full">
            <span className="crm-vf-label">Documents</span>
            <div className="crm-related-doc-list">
              {kycDocuments.map((doc) => (
                <Card
                  key={doc.id ?? `${doc.fileUrl}-${doc.documentType}`}
                  size="small"
                  className="crm-related-doc-card"
                  title={doc.documentType || 'Document'}
                >
                  <Space direction="vertical" size={4}>
                    <span><strong>Status:</strong> {doc.status || 'PENDING'}</span>
                    <span><strong>Category:</strong> {doc.category || 'KYC'}</span>
                    <span><strong>File Name:</strong> {doc.fileName || 'N/A'}</span>
                    <span><strong>URL:</strong> {doc.fileUrl || 'N/A'}</span>
                  </Space>
                </Card>
              ))}
            </div>
          </div>
        )}
      </ProfileSection>
    </div>
  );
};

const DocumentsAlertsReadOnlyView: React.FC<{ documents: ClientDocument[] }> = ({ documents }) => (
  <div className="crm-profile-view">
    <ProfileSection title="Documents Register" subtitle="All submitted documents linked to this client profile">
      <div className="crm-vf crm-vf-full">
        <span className="crm-vf-label">Documents</span>
        {toSafeDocumentList(documents).length === 0 ? (
          <Empty description="No documents found for this client" />
        ) : (
          <div className="crm-related-doc-list">
            {toSafeDocumentList(documents).map((doc) => (
              <Card
                key={doc.id ?? `${doc.fileUrl}-${doc.documentType}`}
                size="small"
                className="crm-related-doc-card"
                title={formatDisplayValue(doc.documentType) || 'Document'}
              >
                <Space direction="vertical" size={4}>
                  <span><strong>Status:</strong> {formatDisplayValue(doc.status || 'PENDING')}</span>
                  <span><strong>Category:</strong> {formatDisplayValue(doc.category || 'N/A')}</span>
                  <span><strong>File Name:</strong> {formatDisplayValue(doc.fileName || 'N/A')}</span>
                  <span><strong>MIME Type:</strong> {formatDisplayValue(doc.mimeType || 'N/A')}</span>
                  <span><strong>File Size:</strong> {formatDisplayValue(doc.fileSize ?? 'N/A')}</span>
                  <span><strong>Issue Date:</strong> {doc.issueDate ? prettyDate(doc.issueDate) : 'N/A'}</span>
                  <span><strong>Expiry Date:</strong> {doc.expiryDate ? prettyDate(doc.expiryDate) : 'N/A'}</span>
                  <span><strong>Uploaded By:</strong> {formatDisplayValue(doc.uploadedBy || 'N/A')}</span>
                  <span><strong>URL:</strong> {formatDisplayValue(doc.fileUrl || 'N/A')}</span>
                </Space>

                {toSafeAlertList(doc.alerts).length > 0 && (
                  <div className="crm-related-alert-list" style={{ marginTop: 12 }}>
                    {toSafeAlertList(doc.alerts).map((alert) => (
                      <div key={`${doc.id}-${alert.alertType}-${alert.alertDate}`} className="crm-related-alert-item">
                        <span>
                          {formatDisplayValue(alert.alertType || 'Alert')}
                          {' '}
                          ({alert.alertDate ? prettyDate(alert.alertDate) : 'No date'})
                          {' '}
                          -
                          {' '}
                          {alert.isResolved ? 'Resolved' : 'Open'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </ProfileSection>
  </div>
);

const ClientProfileView: React.FC<{ values: ClientFormValues; activeClient: CRMClient | null }> = ({ values, activeClient }) => {
  const isCorporate = values.clientType === 'CORPORATE';
  const name = isCorporate
    ? values.corporateName || activeClient?.companyName || 'Unknown Company'
    : `${values.firstName || ''} ${values.lastName || ''}`.trim() || activeClient?.fullName || 'Unknown Client';
  const initial = name.charAt(0).toUpperCase();
  const metaLine = isCorporate
    ? values.industry || activeClient?.occupation || 'Corporate Client'
    : values.occupation || 'Individual Client';

  return (
    <div className="crm-profile-view">
      {/* Hero banner */}
      <div className="crm-profile-hero">
        <div className="crm-profile-hero-avatar">{initial}</div>
        <div className="crm-profile-hero-body">
          <div className="crm-profile-hero-name">{name}</div>
          <div className="crm-profile-hero-meta">{metaLine}</div>
          <div className="crm-profile-hero-badges">
            <Tag color={isCorporate ? 'geekblue' : 'cyan'}>{isCorporate ? 'Corporate' : 'Individual'}</Tag>
            {activeClient && (
              <Tag color={activeClient.status === 'ACTIVE' ? 'success' : activeClient.status === 'INACTIVE' ? 'default' : 'error'}>
                {activeClient.status}
              </Tag>
            )}
            {activeClient && (
              <Tag color={activeClient.kycStatus === 'VERIFIED' ? 'success' : activeClient.kycStatus === 'PENDING' ? 'warning' : 'error'}>
                KYC: {activeClient.kycStatus}
              </Tag>
            )}
          </div>
        </div>
      </div>

      {/* Corporate: Company Details */}
      {isCorporate && (
        <ProfileSection title="Company Details" subtitle="Business registration and corporate information">
          <ViewField label="Corporate Name" value={values.corporateName} />
          <ViewField label="Trade Name" value={values.tradeName} />
          <ViewField label="BRN" value={values.brn} />
          <ViewField label="VAT Number" value={values.vatNumber} />
          <ViewField label="Industry" value={values.industry} />
          <ViewField label="Incorporation Date" value={values.incorporationDate ? prettyDate(values.incorporationDate) : undefined} />
          <ViewField label="Legal Structure" value={values.legalStructure} />
          <ViewField label="Products / Services" value={values.productsServices} full />
        </ProfileSection>
      )}

      {/* Individual: Personal Details */}
      {!isCorporate && (
        <ProfileSection title="Personal Details" subtitle="Basic personal and profile information">
          <ViewField label="First Name" value={values.firstName} />
          <ViewField label="Middle Name" value={values.middleName} />
          <ViewField label="Last Name" value={values.lastName} />
          <ViewField label="Date of Birth" value={values.dob ? prettyDate(values.dob) : undefined} />
          <ViewField label="Gender" value={values.gender} />
          <ViewField label="Marital Status" value={values.maritalStatus} />
          <ViewField label="Nationality" value={values.nationality} />
        </ProfileSection>
      )}

      {/* Individual: Professional Info */}
      {!isCorporate && (
        <ProfileSection title="Professional Info" subtitle="Employment, income, and identification details">
          <ViewField label="Occupation" value={values.occupation} />
          <ViewField label="Employer Name" value={values.employerName} />
          <ViewField
            label="Annual Income"
            value={values.annualIncome ? `MUR ${Number(values.annualIncome).toLocaleString()}` : undefined}
          />
          <ViewField label="NIC Number" value={values.nicNumber} />
          <ViewField label="Passport Number" value={values.passportNumber} />
          <ViewField label="License Number" value={values.licenseNumber} />
          <ViewField label="License Expiry" value={values.licenseExpiry ? prettyDate(values.licenseExpiry) : undefined} />
        </ProfileSection>
      )}

      {/* Contact Information */}
      <ProfileSection title="Contact Information" subtitle="Email, phone, and other contact channels">
        <ViewField label="Email Address" value={values.email} />
        <ViewField label="Mobile Number" value={values.phone} />
        <ViewField label="WhatsApp" value={values.whatsapp} />
        <ViewField label="Alternate Phone" value={values.alternatePhone} />
        <ViewField label="Website" value={values.website} />
      </ProfileSection>

      {/* Address */}
      <ProfileSection title="Address" subtitle="Residential or registered business address">
        <ViewField label="Address Type" value={values.addressType} />
        <ViewField label="City" value={values.city} />
        <ViewField label="Address Line 1" value={values.addressLine1} full />
        <ViewField label="Address Line 2" value={values.addressLine2} full />
        <ViewField label="Country" value={values.country} />
        <ViewField label="Postal Code" value={values.postalCode} />
      </ProfileSection>

      {/* Next of Kin — Individual only */}
      {!isCorporate && (
        <ProfileSection title="Next of Kin" subtitle="Emergency contact and relationship details">
          <ViewField label="Name" value={values.nextOfKinName} />
          <ViewField label="Relationship" value={values.nextOfKinRelationship} />
          <ViewField label="Phone" value={values.nextOfKinPhone} />
          <ViewField label="Email" value={values.nextOfKinEmail} />
          <ViewField label="Address" value={values.nextOfKinAddress} full />
        </ProfileSection>
      )}
    </div>
  );
};

const INDIVIDUAL_STEP_REQUIRED: string[][] = [
  ['firstName', 'lastName'],
  [],
  ['email', 'phone'],
  [],
];

const CORPORATE_STEP_REQUIRED: string[][] = [
  [],
  ['email', 'phone'],
];

const CRM: React.FC = () => {
  const screens = useBreakpoint();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isMobile = !screens.md;
  const isNarrow = !screens.xl;
  const [search, setSearch] = useState('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'ALL' | Client['clientType']>('ALL');
  const [kycFilter, setKycFilter] = useState<'ALL' | Client['kycStatus']>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ClientStatus>('ALL');
  const [riskFilter, setRiskFilter] = useState<'ALL' | RiskRating>('ALL');
  const [organizationFilter, setOrganizationFilter] = useState('');
  const [assignedAgentFilter, setAssignedAgentFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | CRMClient['sourceChannel']>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('create');
  const [activeClient, setActiveClient] = useState<CRMClient | null>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm<ClientFormValues>();
  const [currentStep, setCurrentStep] = useState(0);
  const [clientViewValues, setClientViewValues] = useState<ClientFormValues | null>(null);
  const clientTypeWatch = Form.useWatch('clientType', form) ?? 'INDIVIDUAL';

  // Workflow Controls drawer state
  const [workflowDrawerOpen, setWorkflowDrawerOpen] = useState(false);
  const [workflowPanelMode, setWorkflowPanelMode] = useState<PanelMode>('edit');
  const [workflowClient, setWorkflowClient] = useState<CRMClient | null>(null);
  const [workflowViewData, setWorkflowViewData] = useState<WorkflowFormValues | null>(null);
  const [savingWorkflow, setSavingWorkflow] = useState(false);
  const [workflowForm] = Form.useForm<WorkflowFormValues>();

  // KYC Review drawer state
  const [kycDrawerOpen, setKycDrawerOpen] = useState(false);
  const [kycPanelMode, setKycPanelMode] = useState<PanelMode>('edit');
  const [kycClient, setKycClient] = useState<CRMClient | null>(null);
  const [kycLastRecord, setKycLastRecord] = useState<ClientKycRecord | null>(null);
  const [kycLastValues, setKycLastValues] = useState<KycFormValues | null>(null);
  const [kycEditExisting, setKycEditExisting] = useState(false);
  const [savingKyc, setSavingKyc] = useState(false);
  const [loadingKyc, setLoadingKyc] = useState(false);
  const [kycForm] = Form.useForm<KycFormValues>();
  const [statusBusyClientId, setStatusBusyClientId] = useState<string | null>(null);
  const [detailActiveTab, setDetailActiveTab] = useState('overview');
  const [clientDocuments, setClientDocuments] = useState<ClientDocument[]>([]);

  const applySearchFilter = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const applyTypeFilter = (value: 'ALL' | Client['clientType']) => {
    setTypeFilter(value);
    setCurrentPage(1);
  };

  const applyKycFilter = (value: 'ALL' | Client['kycStatus']) => {
    setKycFilter(value);
    setCurrentPage(1);
  };

  const applyStatusFilter = (value: 'ALL' | ClientStatus) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  const applyRiskFilter = (value: 'ALL' | RiskRating) => {
    setRiskFilter(value);
    setCurrentPage(1);
  };

  const applySourceFilter = (value: 'ALL' | CRMClient['sourceChannel']) => {
    setSourceFilter(value);
    setCurrentPage(1);
  };

  const applyOrganizationFilter = (value: string) => {
    setOrganizationFilter(value);
    setCurrentPage(1);
  };

  const applyAssignedAgentFilter = (value: string) => {
    setAssignedAgentFilter(value);
    setCurrentPage(1);
  };

  const crmServerFilters = useMemo<CRMServerFilterShape>(() => ({
    clientType: typeFilter === 'ALL' ? undefined : typeFilter,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    riskLevel: riskFilter === 'ALL' ? undefined : riskFilter,
    organizationId: organizationFilter.trim() || undefined,
    assignedAgentId: assignedAgentFilter.trim() || undefined,
    kycStatus: kycFilter === 'ALL' ? undefined : kycFilter,
  }), [typeFilter, statusFilter, riskFilter, organizationFilter, assignedAgentFilter, kycFilter]);

  const clientsQuery = useQuery({
    queryKey: ['crm-clients', crmServerFilters],
    queryFn: async () => {
      const data = await fetchClients(crmServerFilters);
      return sortClientsByCreatedAtDesc(data.map(toCRMClient));
    },
    staleTime: 30_000,
  });

  const clients = useMemo(() => clientsQuery.data ?? [], [clientsQuery.data]);
  const loading = clientsQuery.isLoading;
  const queryError = clientsQuery.error;
  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Unable to load clients') : null;

  useEffect(() => {
    if (!(queryError instanceof ApiError) || queryError.status !== 401) return;
    message.error('Session expired. Please sign in again.');
    navigate('/login');
  }, [navigate, queryError]);

  const patchAllClientCaches = useCallback((updatedClient: CRMClient) => {
    const allClientQueries = queryClient.getQueriesData<CRMClient[]>({ queryKey: ['crm-clients'] });

    allClientQueries.forEach(([cacheKey, cacheValue]) => {
      if (!cacheValue) return;
      const [, filters] = cacheKey as [string, CRMServerFilterShape | undefined];

      const withoutCurrent = cacheValue.filter((row) => row.id !== updatedClient.id);
      const merged = matchesServerFilters(updatedClient, filters)
        ? sortClientsByCreatedAtDesc([updatedClient, ...withoutCurrent])
        : withoutCurrent;

      queryClient.setQueryData(cacheKey, merged);
    });
  }, [queryClient]);

  const revalidateClientsInBackground = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ['crm-clients'], refetchType: 'inactive' });
  }, [queryClient]);

  const createClientMutation = useMutation({
    mutationFn: (payload: CreateClientPayload) => createClient(payload),
  });

  const updateClientMutation = useMutation({
    mutationFn: ({ clientId, payload }: { clientId: string; payload: UpdateClientPayload }) => updateClient(clientId, payload),
  });

  const workflowMutation = useMutation({
    mutationFn: ({ clientId, payload }: { clientId: string; payload: WorkflowPayload }) => updateClientWorkflow(clientId, payload),
  });

  const kycMutation = useMutation({
    mutationFn: ({ clientId, payload }: { clientId: string; payload: KycActionPayload }) => createKycAction(clientId, payload),
  });

  const filteredClients = useMemo(() => {
    const query = search.trim().toLowerCase();

    return clients.filter((client) => {
      const matchesQuery =
        !query ||
        client.fullName.toLowerCase().includes(query) ||
        client.email.toLowerCase().includes(query) ||
        client.phone.toLowerCase().includes(query) ||
        client.companyName.toLowerCase().includes(query);

      const matchesType = typeFilter === 'ALL' || client.clientType === typeFilter;
      const matchesKyc = kycFilter === 'ALL' || client.kycStatus === kycFilter;
      const matchesStatus = statusFilter === 'ALL' || client.status === statusFilter;
      const matchesRisk = riskFilter === 'ALL' || client.riskRating === riskFilter;
      const matchesOrganization = !organizationFilter || client.organizationId.toLowerCase().includes(organizationFilter.toLowerCase());
      const matchesAgent = !assignedAgentFilter || client.assignedAgentId.toLowerCase().includes(assignedAgentFilter.toLowerCase());
      const matchesSource = sourceFilter === 'ALL' || client.sourceChannel === sourceFilter;

      return matchesQuery && matchesType && matchesKyc && matchesStatus && matchesRisk && matchesOrganization && matchesAgent && matchesSource;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [clients, search, typeFilter, kycFilter, statusFilter, riskFilter, organizationFilter, assignedAgentFilter, sourceFilter]);

  const summary = useMemo(() => {
    const total = filteredClients.length;
    const active = filteredClients.filter((x) => x.isActive).length;
    const kycPending = filteredClients.filter((x) => x.kycStatus === 'PENDING').length;
    const highRisk = filteredClients.filter((x) => x.riskRating === 'HIGH').length;
    return { total, active, kycPending, highRisk };
  }, [filteredClients]);

  const paginatedClients = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredClients.slice(start, start + pageSize);
  }, [filteredClients, currentPage, pageSize]);

  const openCreateDrawer = () => {
    setDrawerMode('create');
    setActiveClient(null);
    form.setFieldsValue(emptyFormDefaults);
    setCurrentStep(0);
    setDrawerOpen(true);
  };

  const openClientDrawer = async (client: CRMClient, mode: DrawerMode) => {
    setDrawerMode(mode);
    setActiveClient(client);
    setDetailActiveTab('overview');

    try {
      const fullClient = await queryClient.fetchQuery({
        queryKey: ['crm-client', client.id],
        queryFn: () => fetchClientById(client.id),
        staleTime: 30_000,
      });
      const formVals = toFormValuesFromClient(fullClient);
      form.setFieldsValue(formVals);
      setClientViewValues(formVals);
      const docs = await fetchClientDocuments(client.id);
      setClientDocuments(toSafeDocumentList(docs));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        message.error('Session expired. Please sign in again.');
        navigate('/login');
        return;
      }
      const [firstName = '', ...rest] = client.fullName.split(' ');
      const fallbackVals: ClientFormValues = {
        ...emptyFormDefaults,
        organizationId: client.organizationId,
        assignedAgentId: client.assignedAgentId,
        source: client.source,
        status: client.status,
        riskScore: client.riskScore,
        firstName,
        lastName: rest.join(' '),
        email: client.email,
        phone: client.phone,
        clientType: client.clientType,
        kycStatus: client.kycStatus,
        riskLevel: client.riskRating === 'UNSPECIFIED' ? 'LOW' : client.riskRating,
        occupation: client.occupation,
        corporateName: client.companyName,
        city: client.city,
        country: client.country,
        nextOfKinName: client.nextOfKinName,
        nextOfKinRelationship: client.nextOfKinRelationship,
      };
      form.setFieldsValue(fallbackVals);
      setClientViewValues(fallbackVals);
      setClientDocuments([]);
      message.warning('Loaded basic client profile. Full details could not be fetched.');
    }
    setCurrentStep(0);
    setDrawerOpen(true);
  };

  const toggleClientStatus = (client: CRMClient) => {
    if (statusBusyClientId === client.id) return;

    const nextStatus: ClientStatus = client.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionLabel = nextStatus === 'ACTIVE' ? 'Restore' : 'Deactivate';

    Modal.confirm({
      title: `${actionLabel} client?`,
      content: nextStatus === 'ACTIVE'
        ? 'This will reactivate the client profile and restore regular access.'
        : 'This will set client status to INACTIVE without deleting profile history.',
      okText: actionLabel,
      okButtonProps: { danger: nextStatus !== 'ACTIVE' },
      onOk: async () => {
        try {
          setStatusBusyClientId(client.id);
          const saved = await workflowMutation.mutateAsync({
            clientId: client.id,
            payload: { status: nextStatus },
          });

          const mappedSaved = toCRMClient(saved);
          patchAllClientCaches(mappedSaved);
          queryClient.setQueryData(['crm-client', saved.id], saved);
          void revalidateClientsInBackground();

          message.success(`${client.fullName} marked as ${nextStatus.toLowerCase()}`);
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            message.error('Session expired. Please sign in again.');
            navigate('/login');
            return;
          }

          message.error(err instanceof Error ? err.message : 'Unable to update client status');
        } finally {
          setStatusBusyClientId(null);
        }
      },
    });
  };

  const openWorkflowDrawer = (client: CRMClient) => {
    setWorkflowClient(client);
    setWorkflowPanelMode('edit');
    setWorkflowViewData(null);
    const vals: WorkflowFormValues = {
      status: client.status,
      source: (client.source as string) || '',
      organizationId: client.organizationId || '',
      assignedAgentId: client.assignedAgentId || '',
      riskScore: client.riskScore ?? 0,
      riskLevel: client.riskRating === 'UNSPECIFIED' ? 'LOW' : (client.riskRating as RiskRating),
      riskFactorValues: [],
      riskAssessments: [],
      agentAssignments: client.assignedAgentId
        ? [{ agentId: client.assignedAgentId, assignedAt: new Date().toISOString(), isActive: true }]
        : [],
    };
    workflowForm.setFieldsValue(vals);
    setWorkflowDrawerOpen(true);
  };

  const handleWorkflowSave = async (values: WorkflowFormValues) => {
    if (!workflowClient) return;
    try {
      setSavingWorkflow(true);
      const nowIso = new Date().toISOString();
      const riskFactorValues = (values.riskFactorValues ?? []).filter((r) => r?.riskFactorId?.trim());
      const riskAssessments = (values.riskAssessments ?? []).filter((a) => a?.score !== undefined)
        .map((a) => ({ ...a, assessedAt: toIsoStringOrUndefined(a.assessedAt) || nowIso }));
      const agentAssignments = (values.agentAssignments ?? []).filter((a) => a?.agentId?.trim())
        .map((a) => ({ ...a, assignedAt: toIsoStringOrUndefined(a.assignedAt) || nowIso }));

      const payload: WorkflowPayload = {
        status: values.status,
        source: values.source?.trim() || undefined,
        organizationId: values.organizationId?.trim() || undefined,
        assignedAgentId: values.assignedAgentId?.trim() || undefined,
        riskScore: values.riskScore ?? 0,
        riskLevel: values.riskLevel,
        riskFactorValues: riskFactorValues.length ? riskFactorValues : undefined,
        riskAssessments: riskAssessments.length ? riskAssessments : undefined,
        agentAssignments: agentAssignments.length ? agentAssignments : undefined,
      };
      const saved = await workflowMutation.mutateAsync({ clientId: workflowClient.id, payload });
      const mappedSaved = toCRMClient(saved);
      patchAllClientCaches(mappedSaved);
      queryClient.setQueryData(['crm-client', saved.id], saved);
      void revalidateClientsInBackground();
      setWorkflowViewData(values);
      setWorkflowPanelMode('view');
      notification.success({
        placement: 'topRight',
        message: 'Workflow Updated',
        description: `Workflow controls saved for ${workflowClient.fullName}.`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        message.error('Session expired. Please sign in again.');
        navigate('/login');
        return;
      }

      notification.error({
        placement: 'topRight',
        message: 'Save Failed',
        description: err instanceof Error ? err.message : 'Unable to update workflow controls.',
      });
    } finally {
      setSavingWorkflow(false);
    }
  };

  const openKycDrawer = async (client: CRMClient) => {
    setKycClient(client);
    setKycLastRecord(null);
    setKycLastValues(null);
    kycForm.resetFields();
    setKycDrawerOpen(true);
    setKycEditExisting(false);
    setLoadingKyc(true);
    try {
      const records = await fetchClientKycRecords(client.id);
      if (records && records.length > 0) {
        // Sort by most recent (backend may not guarantee order)
        const latest = records[0];
        const mappedValues: KycFormValues = {
          status: (latest.status as KycFormValues['status']) ?? 'PENDING',
          riskFlag: (latest.riskFlag as KycFormValues['riskFlag']) ?? 'NORMAL',
          remarks: latest.remarks ?? '',
          verifiedBy: readStringField((latest as Record<string, unknown>).verifiedBy),
          verifiedAt: readStringField((latest as Record<string, unknown>).verifiedAt),
          documents: (latest.documents ?? []).map((d) => {
            const documentData = d as Record<string, unknown>;

            return {
              documentType: d.documentType ?? '',
              fileUrl: readStringField(documentData.fileUrl) || readStringField(documentData.documentUrl),
              fileName: readStringField(documentData.fileName),
              mimeType: readStringField(documentData.mimeType),
              fileSize: readNumberField(documentData.fileSize),
              issueDate: readStringField(documentData.issueDate),
              expiryDate: readStringField(documentData.expiryDate),
              uploadedBy: readStringField(documentData.uploadedBy),
              status: (d.status as KycDocumentRow['status']) ?? 'PENDING',
              isVerified: readBooleanField(documentData.isVerified),
            };
          }),
        };
        setKycLastRecord(latest);
        setKycLastValues(mappedValues);
        setKycPanelMode('view');
      } else {
        setKycPanelMode('edit');
        setKycEditExisting(false);
        kycForm.setFieldsValue({
          status: client.kycStatus as KycFormValues['status'],
          riskFlag: 'NORMAL',
          remarks: '',
          documents: [],
        });
      }
    } catch {
      // If fetch fails, fall back to edit mode
      setKycPanelMode('edit');
      setKycEditExisting(false);
      kycForm.setFieldsValue({
        status: client.kycStatus as KycFormValues['status'],
        riskFlag: 'NORMAL',
        remarks: '',
        documents: [],
      });
    } finally {
      setLoadingKyc(false);
    }
  };

  const handleKycSave = async (values: KycFormValues) => {
    if (!kycClient) return;
    try {
      setSavingKyc(true);

      if (kycEditExisting && kycLastRecord?.id) {
        const updatePayload = {
          status: values.status,
          riskFlag: values.riskFlag ?? 'NORMAL',
          remarks: values.remarks?.trim() || undefined,
          ...(values.status === 'VERIFIED' && values.verifiedBy?.trim() ? { verifiedBy: values.verifiedBy.trim() } : {}),
          ...(values.status === 'VERIFIED' && toIsoStringOrUndefined(values.verifiedAt)
            ? { verifiedAt: toIsoStringOrUndefined(values.verifiedAt) }
            : {}),
        };

        const updatedRecord = await updateClientKycRecord(kycClient.id, kycLastRecord.id, updatePayload);
        const refreshedClient = await fetchClientById(kycClient.id);
        const mappedRefreshedClient = toCRMClient(refreshedClient);
        patchAllClientCaches(mappedRefreshedClient);
        queryClient.setQueryData(['crm-client', refreshedClient.id], refreshedClient);
        void revalidateClientsInBackground();

        const updatedValues: KycFormValues = {
          ...values,
          verifiedBy: readStringField((updatedRecord as Record<string, unknown>).verifiedBy) || values.verifiedBy,
          verifiedAt: readStringField((updatedRecord as Record<string, unknown>).verifiedAt) || values.verifiedAt,
          documents: kycLastValues?.documents ?? [],
        };

        setKycLastRecord(updatedRecord);
        setKycLastValues(updatedValues);
        setKycPanelMode('view');
        setKycEditExisting(false);

        notification.success({
          placement: 'topRight',
          message: 'KYC Record Updated',
          description: `KYC record updated for ${kycClient.fullName}.`,
        });

        return;
      }

      const validDocs = (values.documents ?? []).filter((d) => d?.fileUrl?.trim());
      const payload: KycActionPayload = {
        status: values.status,
        riskFlag: values.riskFlag ?? 'NORMAL',
        remarks: values.remarks?.trim() || undefined,
        documents: validDocs.length
          ? validDocs.map((d) => ({
              documentType: d.documentType || undefined,
              category: 'KYC' as const,
              fileName: d.fileName?.trim() || undefined,
              fileUrl: d.fileUrl.trim(),
              mimeType: d.mimeType?.trim() || undefined,
              fileSize: d.fileSize ? Number(d.fileSize) : undefined,
              issueDate: d.issueDate?.trim() || undefined,
              expiryDate: d.expiryDate?.trim() || undefined,
              status: d.status || 'PENDING',
              isVerified: d.isVerified ?? false,
              verifications: [{ status: 'PENDING', remarks: 'Awaiting compliance review' }],
            }))
          : undefined,
      };
      const response = await kycMutation.mutateAsync({ clientId: kycClient.id, payload });
      const refreshedClient = await fetchClientById(kycClient.id);
      const mappedRefreshedClient = toCRMClient(refreshedClient);
      patchAllClientCaches(mappedRefreshedClient);
      queryClient.setQueryData(['crm-client', refreshedClient.id], refreshedClient);
      void revalidateClientsInBackground();
      setKycLastRecord(response.kycRecord);
      setKycLastValues({ ...values, verifiedBy: undefined, verifiedAt: undefined });
      setKycPanelMode('view');
      setKycEditExisting(false);
      notification.success({
        placement: 'topRight',
        message: 'KYC Submitted',
        description: `KYC record created for ${kycClient.fullName}.`,
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        message.error('Session expired. Please sign in again.');
        navigate('/login');
        return;
      }

      notification.error({
        placement: 'topRight',
        message: 'Submission Failed',
        description: err instanceof Error ? err.message : 'Unable to submit KYC review.',
      });
    } finally {
      setSavingKyc(false);
    }
  };

  const handleSave = async (values: ClientFormValues) => {
    try {
      setSaving(true);

      const nowIso = new Date().toISOString();

      const profilePayload: UpdateClientPayload = {
        clientType: normalizeClientType(values.clientType),
        individualDetails: values.clientType === 'INDIVIDUAL' ? {
          firstName: values.firstName,
          middleName: optionalText(values.middleName),
          lastName: values.lastName,
          dob: optionalText(values.dob),
          gender: optionalText(values.gender),
          maritalStatus: optionalText(values.maritalStatus),
          nationality: optionalText(values.nationality),
          occupation: optionalText(values.occupation),
          employerName: optionalText(values.employerName),
          annualIncome: values.annualIncome,
          nicNumber: optionalText(values.nicNumber),
          passportNumber: optionalText(values.passportNumber),
          licenseNumber: optionalText(values.licenseNumber),
          licenseExpiry: optionalText(values.licenseExpiry),
        } : undefined,
        corporateDetails: values.clientType === 'CORPORATE' ? {
          corporateName: optionalText(values.corporateName),
          tradeName: optionalText(values.tradeName),
          brn: optionalText(values.brn),
          vatNumber: optionalText(values.vatNumber),
          industry: optionalText(values.industry),
          ...(optionalText(values.incorporationDate) ? { incorporationDate: optionalText(values.incorporationDate) } : {}),
          ...(optionalText(values.legalStructure) ? { legalStructure: optionalText(values.legalStructure) } : {}),
          ...(optionalText(values.productsServices) ? { productsServices: optionalText(values.productsServices) } : {}),
        } : undefined,
        addresses: [{
          addressType: optionalText(values.addressType) || 'REGISTERED',
          line1: optionalText(values.addressLine1),
          line2: optionalText(values.addressLine2),
          ...(optionalText(values.addressLine3) ? { line3: optionalText(values.addressLine3) } : {}),
          city: optionalText(values.city),
          postalCode: optionalText(values.postalCode),
          country: optionalText(values.country),
        }],
        contacts: [{
          email: values.email,
          phone: values.phone,
          whatsapp: optionalText(values.whatsapp),
          alternatePhone: optionalText(values.alternatePhone),
          website: optionalText(values.website),
          isPrimary: true,
        }],
        relationships: values.clientType === 'INDIVIDUAL' && optionalText(values.nextOfKinName)
          ? [{
            type: 'NEXT_OF_KIN',
            name: optionalText(values.nextOfKinName),
            relationship: optionalText(values.nextOfKinRelationship),
            address: optionalText(values.nextOfKinAddress),
            phone: optionalText(values.nextOfKinPhone),
            email: optionalText(values.nextOfKinEmail),
          }]
          : undefined,
      };

      const createPayload: CreateClientPayload = {
        clientType: normalizeClientType(values.clientType),
        organizationId: values.organizationId?.trim() || undefined,
        source: values.source?.trim() || 'Website',
        status: normalizeClientStatus(values.status),
        riskLevel: normalizeRiskLevel(values.riskLevel),
        riskScore: values.riskScore,
        assignedAgentId: values.assignedAgentId?.trim() || undefined,
        ...profilePayload,
        agentAssignments: values.assignedAgentId ? [{
          agentId: values.assignedAgentId,
          assignedAt: nowIso,
          isActive: true,
        }] : [],
        kycRecords: [{
          status: values.kycStatus,
          riskFlag: normalizeRiskFlag(values.kycRiskFlag),
          remarks: optionalText(values.kycRemarks),
          documents: optionalText(values.kycDocumentUrl) ? [{
            documentType: optionalText(values.kycDocumentType),
            documentUrl: optionalText(values.kycDocumentUrl),
            status: 'PENDING',
            uploadedAt: nowIso,
          }] : [],
        }],
        riskAssessments: [{
          score: values.riskScore,
          riskLevel: normalizeRiskLevel(values.riskLevel),
          assessedAt: nowIso,
          assessedBy: values.assignedAgentId,
        }],
        riskFactorValues: optionalText(values.riskFactorId) ? [{
          riskFactorId: optionalText(values.riskFactorId),
          value: optionalText(values.riskFactorValue),
          score: values.riskFactorScore,
        }] : [],
        documents: optionalText(values.documentFileUrl) ? [{
          documentType: optionalText(values.documentType),
          category: optionalText(values.documentCategory),
          fileName: optionalText(values.documentFileName),
          fileUrl: optionalText(values.documentFileUrl),
          ...(optionalText(values.documentMimeType) ? { mimeType: optionalText(values.documentMimeType) } : {}),
          ...(values.documentFileSize ? { fileSize: values.documentFileSize } : {}),
          ...(optionalText(values.documentIssueDate) ? { issueDate: optionalText(values.documentIssueDate) } : {}),
          ...(optionalText(values.documentExpiryDate) ? { expiryDate: optionalText(values.documentExpiryDate) } : {}),
          status: 'PENDING',
          isVerified: false,
          uploadedBy: values.assignedAgentId,
          verifications: [{ status: 'PENDING', remarks: 'Awaiting review' }],
        }] : [],
      };

      const saved = drawerMode === 'create'
        ? await createClientMutation.mutateAsync(createPayload)
        : await updateClientMutation.mutateAsync({ clientId: activeClient!.id, payload: profilePayload });

      const mappedSaved = toCRMClient(saved);
      patchAllClientCaches(mappedSaved);
      queryClient.setQueryData(['crm-client', saved.id], saved);
      void revalidateClientsInBackground();

      setDrawerOpen(false);
      notification.success({
        className: 'crm-save-notice crm-save-notice-success',
        placement: 'topRight',
        duration: 3.5,
        message: drawerMode === 'create' ? 'Profile Created' : 'Profile Updated',
        description: (
          <div className="crm-save-notice-body">
            <p className="crm-save-notice-lead">
              {drawerMode === 'create' ? 'Client profile has been saved successfully.' : 'Your client changes have been saved successfully.'}
            </p>
            <p className="crm-save-notice-caption">The form sheet is now closed and the list is refreshed.</p>
          </div>
        ),
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        message.error('Session expired. Please sign in again.');
        navigate('/login');
        return;
      }

      const details = normalizeSaveErrorMessages(err);
      notification.error({
        className: 'crm-save-notice crm-save-notice-error',
        placement: 'topRight',
        duration: 6,
        message: 'Save Failed',
        description: (
          <div className="crm-save-notice-body">
            <p className="crm-save-notice-lead">Please review these fields and try again:</p>
            <ul className="crm-save-notice-list">
              {details.slice(0, 5).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ),
      });
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnsType<CRMClient> = [
    {
      title: 'Client',
      dataIndex: 'fullName',
      key: 'fullName',
      width: 240,
      render: (_, row) => (
        <div className="crm-client-cell">
          <div className="crm-avatar">{row.fullName.charAt(0).toUpperCase()}</div>
          <div>
            <div className="crm-client-name">{row.fullName}</div>
            <div className="crm-client-sub">{row.companyName}</div>
          </div>
        </div>
      ),
    },
    {
      title: 'Contact',
      dataIndex: 'email',
      key: 'email',
      width: 230,
      render: (_, row) => (
        <div>
          <div className="crm-contact-primary">{row.email}</div>
          <div className="crm-client-sub">{row.phone}</div>
        </div>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'clientType',
      key: 'clientType',
      width: 120,
      render: (value: CRMClient['clientType']) => (
        <Tag color={value === 'CORPORATE' ? 'geekblue' : 'cyan'}>{value === 'CORPORATE' ? 'Corporate' : 'Individual'}</Tag>
      ),
    },
    {
      title: 'KYC',
      dataIndex: 'kycStatus',
      key: 'kycStatus',
      width: 120,
      render: (value: CRMClient['kycStatus']) => (
        <Tag color={value === 'VERIFIED' ? 'success' : value === 'PENDING' ? 'warning' : 'error'}>{value}</Tag>
      ),
    },
    {
      title: 'Risk',
      dataIndex: 'riskRating',
      key: 'riskRating',
      width: 100,
      responsive: ['lg'],
      render: (value: CRMClient['riskRating']) => (
        <Tag color={value === 'HIGH' ? 'volcano' : value === 'MEDIUM' ? 'gold' : value === 'LOW' ? 'green' : 'default'}>
          {value === 'UNSPECIFIED' ? 'N/A' : value}
        </Tag>
      ),
    },
    {
      title: 'Source',
      dataIndex: 'sourceChannel',
      key: 'sourceChannel',
      width: 100,
      responsive: ['xl'],
    },
    {
      title: 'Last Interaction',
      dataIndex: 'lastInteraction',
      key: 'lastInteraction',
      width: 120,
      responsive: ['xl'],
      render: (value: string) => prettyDate(value),
    },
    {
      title: '',
      key: 'actions',
      width: 56,
      align: 'center' as const,
      render: (_, row) => {
        const items: MenuProps['items'] = [
          {
            key: 'view',
            label: 'View Profile',
            icon: <EyeOutlined />,
            onClick: () => openClientDrawer(row, 'view'),
          },
          {
            key: 'edit',
            label: 'Edit Profile',
            icon: <EditOutlined />,
            onClick: () => openClientDrawer(row, 'edit'),
          },
          { type: 'divider' },
          {
            key: 'workflow',
            label: 'Workflow Controls',
            icon: <SettingOutlined />,
            onClick: () => openWorkflowDrawer(row),
          },
          {
            key: 'kyc',
            label: 'KYC Review',
            icon: <SafetyCertificateOutlined />,
            onClick: () => openKycDrawer(row),
          },
          { type: 'divider' },
          {
            key: 'toggle',
            label: row.isActive ? 'Disable Client' : 'Enable Client',
            icon: row.isActive ? <StopOutlined /> : <UserSwitchOutlined />,
            danger: row.isActive,
            onClick: () => toggleClientStatus(row),
          },
        ];
        return (
          <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight" overlayClassName="crm-action-menu">
            <Button
              type="text"
              className="crm-action-trigger"
              icon={<MoreOutlined />}
              onClick={(e) => e.stopPropagation()}
              disabled={statusBusyClientId === row.id}
              aria-label={`Actions for ${row.fullName}`}
            />
          </Dropdown>
        );
      },
    },
  ];

  const totalSteps = clientTypeWatch === 'CORPORATE' ? 2 : 4;
  const safeStep = Math.min(currentStep, totalSteps - 1);

  const handleStepNext = async () => {
    const stepFields = clientTypeWatch === 'CORPORATE'
      ? (CORPORATE_STEP_REQUIRED[currentStep] ?? [])
      : (INDIVIDUAL_STEP_REQUIRED[currentStep] ?? []);
    try {
      if (stepFields.length) await form.validateFields(stepFields);
      setCurrentStep((s) => s + 1);
    } catch {
      // form will show validation errors inline
    }
  };

  const isForbiddenError = queryError instanceof ApiError && queryError.status === 403;

  if (isForbiddenError) {
    return (
      <div className="crm-shell">
        <InlineForbidden
          title="CRM clients access denied"
          subtitle="You do not have permission to view CRM client records."
        />
        <Space>
          <Button onClick={() => { void clientsQuery.refetch(); }} icon={<ReloadOutlined />}>
            Retry
          </Button>
          <Button onClick={() => navigate(-1)}>
            Go Back
          </Button>
        </Space>
      </div>
    );
  }

  return (
    <div className="crm-shell">
      <div className="crm-hero">
        <div>
          <div className="page-title">Client Relationship Workspace</div>
          <div className="page-subtitle">Premium command center for onboarding, account upkeep, and profile actions</div>
        </div>
        <Space className="crm-hero-actions">
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              applySearchFilter('');
              applyTypeFilter('ALL');
              applyKycFilter('ALL');
              applyStatusFilter('ALL');
              applyRiskFilter('ALL');
              applyOrganizationFilter('');
              applyAssignedAgentFilter('');
              applySourceFilter('ALL');
              void clientsQuery.refetch();
            }}
          >
            Reset Filters
          </Button>
          <Button type="primary" icon={<UserAddOutlined />} onClick={openCreateDrawer}>Create Client</Button>
        </Space>
      </div>

      {error && !isForbiddenError && (
        <div style={{ marginBottom: 12 }}>
          <Alert type="error" showIcon message="Failed to load clients" description={error} />
        </div>
      )}

      <div className="crm-kpi-grid">
        <div className="crm-kpi-card kpi-indigo"><Statistic title="Total Profiles" value={summary.total} /></div>
        <div className="crm-kpi-card kpi-emerald"><Statistic title="Active Accounts" value={summary.active} /></div>
        <div className="crm-kpi-card kpi-amber"><Statistic title="KYC Pending" value={summary.kycPending} /></div>
        <div className="crm-kpi-card kpi-rose"><Statistic title="High Risk" value={summary.highRisk} /></div>
      </div>

      {isMobile ? (
        <>
          <div className="crm-mobile-searchbar">
            <Input
              value={search}
              onChange={(e) => applySearchFilter(e.target.value)}
              allowClear
              prefix={<SearchOutlined />}
              className="crm-search"
              placeholder="Search name, email, phone, or company"
              aria-label="Search clients"
            />
            <Button
              icon={<SettingOutlined />}
              onClick={() => setFilterSheetOpen(true)}
              className="crm-filter-sheet-btn"
              aria-label="Open filters"
            >
              Filters
            </Button>
          </div>
          <Drawer
            title="Filter Clients"
            placement="bottom"
            height="78vh"
            open={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            destroyOnHidden
          >
            <div className="crm-toolbar crm-toolbar-sheet">
              <Select className="crm-filter" value={typeFilter} onChange={applyTypeFilter} options={[
                { label: 'All Types', value: 'ALL' },
                { label: 'Individual', value: 'INDIVIDUAL' },
                { label: 'Corporate', value: 'CORPORATE' },
              ]} />
              <Select className="crm-filter" value={kycFilter} onChange={applyKycFilter} options={[
                { label: 'All KYC', value: 'ALL' },
                { label: 'Verified', value: 'VERIFIED' },
                { label: 'Pending', value: 'PENDING' },
                { label: 'Rejected', value: 'REJECTED' },
              ]} />
              <Select className="crm-filter" value={statusFilter} onChange={applyStatusFilter} options={[
                { label: 'All Statuses', value: 'ALL' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
                { label: 'Blacklisted', value: 'BLACKLISTED' },
              ]} />
              <Select className="crm-filter" value={riskFilter} onChange={applyRiskFilter} options={[
                { label: 'All Risks', value: 'ALL' },
                { label: 'Low', value: 'LOW' },
                { label: 'Medium', value: 'MEDIUM' },
                { label: 'High', value: 'HIGH' },
              ]} />
              <Select className="crm-filter" value={sourceFilter} onChange={applySourceFilter} options={[
                { label: 'All Sources', value: 'ALL' },
                { label: 'Portal', value: 'Portal' },
                { label: 'Broker', value: 'Broker' },
                { label: 'Branch', value: 'Branch' },
                { label: 'Campaign', value: 'Campaign' },
              ]} />
              <Input
                value={organizationFilter}
                onChange={(e) => applyOrganizationFilter(e.target.value)}
                className="crm-filter"
                placeholder="Organization ID"
                allowClear
                aria-label="Filter by organization ID"
              />
              <Input
                value={assignedAgentFilter}
                onChange={(e) => applyAssignedAgentFilter(e.target.value)}
                className="crm-filter"
                placeholder="Assigned Agent ID"
                allowClear
                aria-label="Filter by assigned agent ID"
              />
            </div>
          </Drawer>
        </>
      ) : (
        <div className="crm-toolbar">
          <Input
            value={search}
            onChange={(e) => applySearchFilter(e.target.value)}
            allowClear
            prefix={<SearchOutlined />}
            className="crm-search"
            placeholder="Search name, email, phone, or company"
            aria-label="Search clients"
          />
          <Select className="crm-filter" value={typeFilter} onChange={applyTypeFilter} options={[
            { label: 'All Types', value: 'ALL' },
            { label: 'Individual', value: 'INDIVIDUAL' },
            { label: 'Corporate', value: 'CORPORATE' },
          ]} />
          <Select className="crm-filter" value={kycFilter} onChange={applyKycFilter} options={[
            { label: 'All KYC', value: 'ALL' },
            { label: 'Verified', value: 'VERIFIED' },
            { label: 'Pending', value: 'PENDING' },
            { label: 'Rejected', value: 'REJECTED' },
          ]} />
          <Select className="crm-filter" value={statusFilter} onChange={applyStatusFilter} options={[
            { label: 'All Statuses', value: 'ALL' },
            { label: 'Active', value: 'ACTIVE' },
            { label: 'Inactive', value: 'INACTIVE' },
            { label: 'Blacklisted', value: 'BLACKLISTED' },
          ]} />
          <Select className="crm-filter" value={riskFilter} onChange={applyRiskFilter} options={[
            { label: 'All Risks', value: 'ALL' },
            { label: 'Low', value: 'LOW' },
            { label: 'Medium', value: 'MEDIUM' },
            { label: 'High', value: 'HIGH' },
          ]} />
          <Select className="crm-filter" value={sourceFilter} onChange={applySourceFilter} options={[
            { label: 'All Sources', value: 'ALL' },
            { label: 'Portal', value: 'Portal' },
            { label: 'Broker', value: 'Broker' },
            { label: 'Branch', value: 'Branch' },
            { label: 'Campaign', value: 'Campaign' },
          ]} />
          <Input
            value={organizationFilter}
            onChange={(e) => applyOrganizationFilter(e.target.value)}
            className="crm-filter"
            placeholder="Organization ID"
            allowClear
            aria-label="Filter by organization ID"
          />
          <Input
            value={assignedAgentFilter}
            onChange={(e) => applyAssignedAgentFilter(e.target.value)}
            className="crm-filter"
            placeholder="Assigned Agent ID"
            allowClear
            aria-label="Filter by assigned agent ID"
          />
        </div>
      )}

      {loading ? (
        <div className="section-card" style={{ padding: 20 }}>
          <Skeleton active paragraph={{ rows: isMobile ? 4 : 8 }} />
        </div>
      ) : filteredClients.length === 0 ? (
        <div className="section-card crm-empty-state" role="status" aria-live="polite">
          <Empty
            description={
              clients.length === 0
                ? 'No clients yet. Start by creating your first client profile.'
                : 'No clients match the current filters.'
            }
          >
            <Button type="primary" icon={<UserAddOutlined />} onClick={openCreateDrawer}>
              Create Client
            </Button>
          </Empty>
        </div>
      ) : isMobile ? (
        <div className="crm-mobile-list-wrap">
          <div className="crm-mobile-list">
            {paginatedClients.map((row) => (
              <Card key={row.id} className="crm-mobile-card" size="small">
                <div className="crm-mobile-head">
                  <div className="crm-client-cell">
                    <div className="crm-avatar">{row.fullName.charAt(0).toUpperCase()}</div>
                    <div>
                      <div className="crm-client-name">{row.fullName}</div>
                      <div className="crm-client-sub">{row.companyName}</div>
                    </div>
                  </div>
                  <Tag color={row.clientType === 'CORPORATE' ? 'geekblue' : 'cyan'}>
                    {row.clientType === 'CORPORATE' ? 'Corporate' : 'Individual'}
                  </Tag>
                </div>

                <div className="crm-mobile-meta">
                  <div>
                    <span>Email</span>
                    <strong>{row.email}</strong>
                  </div>
                  <div>
                    <span>Phone</span>
                    <strong>{row.phone}</strong>
                  </div>
                  <div>
                    <span>KYC</span>
                    <strong>{row.kycStatus}</strong>
                  </div>
                  <div>
                    <span>Risk</span>
                    <strong>{row.riskRating === 'UNSPECIFIED' ? 'N/A' : row.riskRating}</strong>
                  </div>
                </div>

                <div className="crm-mobile-actions">
                  {(() => {
                    const items: MenuProps['items'] = [
                      { key: 'view', label: 'View Profile', icon: <EyeOutlined />, onClick: () => openClientDrawer(row, 'view') },
                      { key: 'edit', label: 'Edit Profile', icon: <EditOutlined />, onClick: () => openClientDrawer(row, 'edit') },
                      { type: 'divider' },
                      { key: 'workflow', label: 'Workflow Controls', icon: <SettingOutlined />, onClick: () => openWorkflowDrawer(row) },
                      { key: 'kyc', label: 'KYC Review', icon: <SafetyCertificateOutlined />, onClick: () => openKycDrawer(row) },
                      { type: 'divider' },
                      { key: 'toggle', label: row.isActive ? 'Disable Client' : 'Enable Client', icon: row.isActive ? <StopOutlined /> : <UserSwitchOutlined />, danger: row.isActive, onClick: () => toggleClientStatus(row) },
                    ];
                    return (
                      <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight" overlayClassName="crm-action-menu">
                        <Button
                          type="text"
                          className="crm-action-trigger"
                          icon={<MoreOutlined />}
                          disabled={statusBusyClientId === row.id}
                          aria-label={`Actions for ${row.fullName}`}
                        />
                      </Dropdown>
                    );
                  })()}
                </div>
              </Card>
            ))}
          </div>

          <div className="crm-mobile-pagination">
            <Pagination
              current={currentPage}
              pageSize={pageSize}
              total={filteredClients.length}
              showSizeChanger
              pageSizeOptions={['6', '8', '12']}
              onChange={(page, size) => {
                setCurrentPage(page);
                setPageSize(size);
              }}
            />
          </div>
        </div>
      ) : (
        <div className="crm-table-wrap">
          <Table
            rowKey="id"
            columns={columns}
            dataSource={filteredClients}
            sticky
            pagination={{
              current: currentPage,
              pageSize,
              total: filteredClients.length,
              showSizeChanger: true,
              showQuickJumper: true,
              pageSizeOptions: ['8', '12', '20', '40'],
              showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} clients`,
              onChange: (page, size) => {
                setCurrentPage(page);
                setPageSize(size);
              },
            }}
            scroll={isNarrow ? { x: 980 } : { x: 920 }}
            locale={{ emptyText: 'No clients match your current filters.' }}
          />
        </div>
      )}

      <Drawer
        title={drawerMode === 'create' ? 'Create Client Profile' : drawerMode === 'edit' ? 'Edit Client Profile' : 'Client Preview'}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={screens.xs ? '100%' : screens.md ? 760 : 820}
        destroyOnHidden
        className="crm-drawer"
        extra={
          drawerMode !== 'view' ? (
            <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
          ) : activeClient ? (
            // <Button
            //   type="primary"
            //   icon={<EditOutlined />}
            //   onClick={() => { void openClientDrawer(activeClient, 'edit'); }}
            // >
            //   Edit Profile
            // </Button>
            undefined
          ) : undefined
        }
      >
        {/* Premium read-only view with related CRM tabs */}
        {drawerMode === 'view' && clientViewValues && activeClient && (
          <Tabs
            activeKey={detailActiveTab}
            onChange={setDetailActiveTab}
            items={[
              {
                key: 'overview',
                label: 'Overview',
                children: <ClientProfileView values={clientViewValues} activeClient={activeClient} />,
              },
              {
                key: 'workflow',
                label: 'Workflow',
                children: (
                  <TabErrorBoundary tabLabel="Workflow">
                    <WorkflowReadOnlyView values={clientViewValues} activeClient={activeClient} />
                  </TabErrorBoundary>
                ),
              },
              {
                key: 'kyc',
                label: 'KYC',
                children: (
                  <TabErrorBoundary tabLabel="KYC">
                    <KycReadOnlyView values={clientViewValues} documents={clientDocuments} />
                  </TabErrorBoundary>
                ),
              },
              {
                key: 'documents',
                label: 'Documents & Alerts',
                children: (
                  <TabErrorBoundary tabLabel="Documents & Alerts">
                    <div className="crm-related-docs">
                      <DocumentsAlertsReadOnlyView documents={clientDocuments} />
                    </div>
                  </TabErrorBoundary>
                ),
              },
            ]}
          />
        )}

        {/* Create / Edit form — always mounted for Form.useWatch, hidden in view mode */}
        <div style={{ display: drawerMode === 'view' ? 'none' : 'block' }}>
        <Form
          id="crm-client-form"
          form={form}
          layout="vertical"
          disabled={drawerMode === 'view'}
          initialValues={emptyFormDefaults}
          onFinish={handleSave}
          onFinishFailed={({ errorFields }) => {
            if (!errorFields.length) return;
            form.scrollToField(errorFields[0].name, { behavior: 'smooth', block: 'center' });
            notification.error({
              className: 'crm-save-notice crm-save-notice-error',
              placement: 'topRight',
              message: 'Validation Needed',
              description: (
                <div className="crm-save-notice-body">
                  <p className="crm-save-notice-lead">Some required fields are incomplete.</p>
                  <p className="crm-save-notice-caption">We highlighted the first field that needs attention.</p>
                </div>
              ),
            });
          }}
        >
          {/* Client Type â€” always visible, drives which step path to follow */}
          <div className="crm-type-bar">
            <Form.Item label="Client Type" name="clientType" rules={[{ required: true }]} style={{ marginBottom: 0 }}>
              <Select
                disabled={drawerMode === 'view'}
                options={[
                  { label: 'Individual', value: 'INDIVIDUAL' },
                  { label: 'Corporate', value: 'CORPORATE' },
                ]}
                onChange={() => setCurrentStep(0)}
              />
            </Form.Item>
          </div>

          {drawerMode !== 'view' && (
            <Steps
              current={safeStep}
              size="small"
              className="crm-form-steps"
              items={clientTypeWatch === 'CORPORATE'
                ? [
                    { title: 'Company Details' },
                    { title: 'Contact & Address' },
                  ]
                : [
                    { title: 'Personal Details' },
                    { title: 'Professional Info' },
                    { title: 'Contact & Address' },
                    { title: 'Next of Kin' },
                  ]
              }
            />
          )}

          {/* Individual — Step 0 | View (individual) */}
          <div style={{ display: clientTypeWatch !== 'CORPORATE' && (drawerMode === 'view' || safeStep === 0) ? 'block' : 'none' }}>
            <FormSection title="Personal Details" subtitle="Basic personal and profile information">
              <Col xs={24} md={12}>
                <Form.Item
                  label="First Name"
                  name="firstName"
                  rules={clientTypeWatch === 'INDIVIDUAL'
                    ? [{ required: true, message: 'First name is required' }]
                    : []}
                >
                  <Input placeholder="Enter first name" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Middle Name" name="middleName">
                  <Input placeholder="Enter middle name" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  label="Last Name"
                  name="lastName"
                  rules={clientTypeWatch === 'INDIVIDUAL'
                    ? [{ required: true, message: 'Last name is required' }]
                    : []}
                >
                  <Input placeholder="Enter last name" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Date of Birth" name="dob" rules={[isoDateRule('Date of Birth')]}>
                  <Input type="date" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Gender" name="gender">
                  <Select placeholder="Select gender" options={[
                    { label: 'Male', value: 'MALE' },
                    { label: 'Female', value: 'FEMALE' },
                    { label: 'Other', value: 'OTHER' },
                  ]} allowClear />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Marital Status" name="maritalStatus">
                  <Select placeholder="Select marital status" options={[
                    { label: 'Single', value: 'SINGLE' },
                    { label: 'Married', value: 'MARRIED' },
                    { label: 'Divorced', value: 'DIVORCED' },
                    { label: 'Widowed', value: 'WIDOWED' },
                  ]} allowClear />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Nationality" name="nationality">
                  <Input placeholder="Mauritian" />
                </Form.Item>
              </Col>
            </FormSection>
          </div>

          {/* Individual — Step 1 | View (individual) */}
          <div style={{ display: clientTypeWatch !== 'CORPORATE' && (drawerMode === 'view' || safeStep === 1) ? 'block' : 'none' }}>
            <FormSection title="Professional Info" subtitle="Employment, income, and identification details">
              <Col xs={24} md={12}>
                <Form.Item label="Occupation" name="occupation">
                  <Input placeholder="Role or job title" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Employer Name" name="employerName">
                  <Input placeholder="Employer or Group" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Annual Income" name="annualIncome">
                  <Input type="number" placeholder="850000" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="NIC Number" name="nicNumber">
                  <Input placeholder="N123456" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Passport Number" name="passportNumber">
                  <Input placeholder="P123456" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="License Number" name="licenseNumber">
                  <Input placeholder="LIC-999" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="License Expiry" name="licenseExpiry" rules={[isoDateRule('License Expiry')]}>
                  <Input type="date" />
                </Form.Item>
              </Col>
            </FormSection>
          </div>

          {/* Corporate — Step 0 | View (corporate) */}
          <div style={{ display: clientTypeWatch === 'CORPORATE' && (drawerMode === 'view' || safeStep === 0) ? 'block' : 'none' }}>
            <FormSection title="Company Details" subtitle="Business registration and corporate information">
              <Col xs={24} md={12}>
                <Form.Item label="Corporate Name" name="corporateName">
                  <Input placeholder="Legal company name" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Trade Name" name="tradeName">
                  <Input placeholder="Trading / brand name" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Business Registration No (BRN)" name="brn">
                  <Input placeholder="BRN..." />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="VAT Number" name="vatNumber">
                  <Input placeholder="VAT..." />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Industry" name="industry">
                  <Input placeholder="Sector or business type" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Incorporation Date" name="incorporationDate" rules={[isoDateRule('Incorporation Date')]}>
                  <Input type="date" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Legal Structure" name="legalStructure">
                  <Input placeholder="e.g. Sole Trader, Ltd, PLC" />
                </Form.Item>
              </Col>
              <Col xs={24} md={24}>
                <Form.Item label="Products / Services" name="productsServices">
                  <Input placeholder="Describe main products or services" />
                </Form.Item>
              </Col>
            </FormSection>
          </div>

          {/* Individual — Step 2 | Corporate — Step 1 | View (both) */}
          <div style={{ display: drawerMode === 'view' || safeStep === (clientTypeWatch === 'CORPORATE' ? 1 : 2) ? 'block' : 'none' }}>
            <FormSection title="Contact Information" subtitle="Email, phone, and other contact details">
              <Col xs={24} md={12}>
                <Form.Item label="Email Address" name="email" rules={[{ required: true, type: 'email', message: 'Valid email is required' }]}>
                  <Input placeholder="client@domain.mu" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Mobile Number" name="phone" rules={[{ required: true, message: 'Phone number is required' }]}>
                  <Input placeholder="+230 ..." />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="WhatsApp" name="whatsapp">
                  <Input placeholder="+230 ..." />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Alternate Phone" name="alternatePhone">
                  <Input placeholder="Optional alternate contact" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Website" name="website">
                  <Input placeholder="https://..." />
                </Form.Item>
              </Col>
            </FormSection>
            <FormSection title="Address" subtitle="Residential or business address">
              <Col xs={24} md={8}>
                <Form.Item label="Address Type" name="addressType">
                  <Select options={[
                    { label: 'Registered', value: 'REGISTERED' },
                    { label: 'Business', value: 'BUSINESS' },
                    { label: 'Correspondence', value: 'CORRESPONDENCE' },
                  ]} />
                </Form.Item>
              </Col>
              <Col xs={24} md={24}>
                <Form.Item label="Address Line 1" name="addressLine1">
                  <Input placeholder="Street and locality" />
                </Form.Item>
              </Col>
              <Col xs={24} md={24}>
                <Form.Item label="Address Line 2" name="addressLine2">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={24}>
                <Form.Item label="Address Line 3" name="addressLine3">
                  <Input placeholder="Optional" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="City" name="city">
                  <Input placeholder="City" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Country" name="country">
                  <Input placeholder="Country" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8}>
                <Form.Item label="Postal Code" name="postalCode">
                  <Input placeholder="Postal code" />
                </Form.Item>
              </Col>
            </FormSection>
          </div>

          {/* Individual only — Next of Kin shown in view mode */}
          <div style={{ display: clientTypeWatch !== 'CORPORATE' && (drawerMode === 'view' || safeStep === 3) ? 'block' : 'none' }}>
            <FormSection title="Next of Kin" subtitle="Emergency contact and relationship details">
              <Col xs={24} md={12}>
                <Form.Item label="Name" name="nextOfKinName">
                  <Input placeholder="Jane Doe" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Relationship" name="nextOfKinRelationship">
                  <Input placeholder="Spouse" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Phone" name="nextOfKinPhone">
                  <Input placeholder="+230..." />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item label="Email" name="nextOfKinEmail">
                  <Input placeholder="jane@example.com" />
                </Form.Item>
              </Col>
              <Col xs={24} md={24}>
                <Form.Item label="Address" name="nextOfKinAddress">
                  <Input placeholder="Residential address" />
                </Form.Item>
              </Col>
            </FormSection>
          </div>

          {drawerMode !== 'view' && (
            <div className="crm-step-nav">
              {safeStep > 0 && (
                <Button onClick={() => setCurrentStep((s) => s - 1)}>Previous</Button>
              )}
              {safeStep < totalSteps - 1 ? (
                <Button type="primary" onClick={handleStepNext}>Next</Button>
              ) : (
                <Button type="primary" loading={saving} onClick={() => form.submit()}>
                  {drawerMode === 'create' ? 'Create Profile' : 'Save Changes'}
                </Button>
              )}
            </div>
          )}
        </Form>
        </div>
      </Drawer>

      {/* ── Workflow Controls Drawer ───────────────────────── */}
      <Drawer
        title={
          <div className="crm-action-drawer-title">
            <SettingOutlined className="crm-action-drawer-icon workflow" />
            <div>
              <div>Workflow Controls</div>
              {workflowClient && <div className="crm-action-drawer-sub">{workflowClient.fullName}</div>}
            </div>
          </div>
        }
        open={workflowDrawerOpen}
        onClose={() => setWorkflowDrawerOpen(false)}
        width={screens.xs ? '100%' : 520}
        destroyOnHidden
        className="crm-drawer"
        extra={
          workflowPanelMode === 'view' ? (
            <Button icon={<EditOutlined />} onClick={() => setWorkflowPanelMode('edit')}>Edit</Button>
          ) : (
            <Button onClick={() => setWorkflowDrawerOpen(false)}>Cancel</Button>
          )
        }
        footer={
          workflowPanelMode === 'edit' ? (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={() => {
                if (workflowViewData) {
                  setWorkflowPanelMode('view');
                } else {
                  setWorkflowDrawerOpen(false);
                }
              }}>
                Cancel
              </Button>
              <Button type="primary" loading={savingWorkflow} onClick={() => workflowForm.submit()}>
                Save Changes
              </Button>
            </div>
          ) : null
        }
      >
        {/* ─ VIEW mode ─ */}
        {workflowPanelMode === 'view' && workflowViewData && (
          <div className="crm-panel-view">
            <div className="crm-panel-view-section">
              <div className="crm-panel-view-section-title">Account Status</div>
              <div className="crm-panel-view-grid">
                <ViewField label="Status" value={workflowViewData.status} />
                <ViewField label="Source" value={workflowViewData.source} />
                <ViewField label="Risk Level" value={workflowViewData.riskLevel} />
                <ViewField label="Risk Score" value={workflowViewData.riskScore !== undefined ? String(workflowViewData.riskScore) : undefined} />
                <ViewField label="Organization ID" value={workflowViewData.organizationId} full />
                <ViewField label="Assigned Agent ID" value={workflowViewData.assignedAgentId} full />
              </div>
            </div>

            {(workflowViewData.riskFactorValues ?? []).length > 0 && (
              <div className="crm-panel-view-section">
                <div className="crm-panel-view-section-title">Risk Factor Values</div>
                {workflowViewData.riskFactorValues.map((r, i) => (
                  <div key={i} className="crm-panel-list-item">
                    <div className="crm-panel-view-grid">
                      <ViewField label="Factor ID" value={r.riskFactorId} full />
                      <ViewField label="Value" value={r.value} />
                      <ViewField label="Score" value={String(r.score)} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(workflowViewData.riskAssessments ?? []).length > 0 && (
              <div className="crm-panel-view-section">
                <div className="crm-panel-view-section-title">Risk Assessments</div>
                {workflowViewData.riskAssessments.map((a, i) => (
                  <div key={i} className="crm-panel-list-item">
                    <div className="crm-panel-view-grid">
                      <ViewField label="Score" value={String(a.score)} />
                      <ViewField label="Risk Level" value={a.riskLevel} />
                      <ViewField label="Assessed At" value={a.assessedAt ? prettyDate(a.assessedAt) : undefined} />
                      <ViewField label="Assessed By" value={a.assessedBy} full />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(workflowViewData.agentAssignments ?? []).length > 0 && (
              <div className="crm-panel-view-section">
                <div className="crm-panel-view-section-title">Agent Assignments</div>
                {workflowViewData.agentAssignments.map((a, i) => (
                  <div key={i} className="crm-panel-list-item">
                    <div className="crm-panel-view-grid">
                      <ViewField label="Agent ID" value={a.agentId} full />
                      <ViewField label="Assigned At" value={a.assignedAt ? prettyDate(a.assignedAt) : undefined} />
                      <ViewField label="Active" value={a.isActive ? 'Yes' : 'No'} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─ EDIT mode ─ */}
        {workflowPanelMode === 'edit' && (
          <Form form={workflowForm} layout="vertical" onFinish={handleWorkflowSave}>
            <div className="crm-action-drawer-section">
              <div className="crm-action-drawer-section-title">Account Status</div>
              <Row gutter={[12, 0]}>
                <Col xs={24} md={12}>
                  <Form.Item label="Client Status" name="status" rules={[{ required: true }]}>
                    <Select options={[
                      { label: 'Active', value: 'ACTIVE' },
                      { label: 'Inactive', value: 'INACTIVE' },
                      { label: 'Blacklisted', value: 'BLACKLISTED' },
                    ]} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item label="Acquisition Source" name="source">
                    <Input placeholder="Broker, Portal, Branch..." />
                  </Form.Item>
                </Col>
              </Row>
            </div>

            <div className="crm-action-drawer-section">
              <div className="crm-action-drawer-section-title">Risk Profile</div>
              <Row gutter={[12, 0]}>
                <Col xs={24} md={12}>
                  <Form.Item label="Risk Level" name="riskLevel" rules={[{ required: true }]}>
                    <Select options={[
                      { label: 'Low', value: 'LOW' },
                      { label: 'Medium', value: 'MEDIUM' },
                      { label: 'High', value: 'HIGH' },
                    ]} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item label="Risk Score (0–100)" name="riskScore">
                    <Input type="number" min={0} max={100} placeholder="0" />
                  </Form.Item>
                </Col>
              </Row>
              <div className="crm-sublist-label">Risk Factor Values</div>
              <Form.List name="riskFactorValues">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...rest }) => (
                      <div key={key} className="crm-sublist-row">
                        <Row gutter={[8, 0]} align="top">
                          <Col xs={24} md={11}>
                            <Form.Item {...rest} name={[name, 'riskFactorId']} label="Factor ID" rules={[uuidRule('Risk Factor ID')]}>
                              <Input placeholder="UUID" />
                            </Form.Item>
                          </Col>
                          <Col xs={20} md={8}>
                            <Form.Item {...rest} name={[name, 'value']} label="Value">
                              <Input placeholder="Description" />
                            </Form.Item>
                          </Col>
                          <Col xs={3} md={4}>
                            <Form.Item {...rest} name={[name, 'score']} label="Score">
                              <Input type="number" placeholder="0" />
                            </Form.Item>
                          </Col>
                          <Col xs={1} md={1} style={{ paddingTop: 30 }}>
                            <MinusCircleOutlined className="crm-kyc-doc-remove" onClick={() => remove(name)} />
                          </Col>
                        </Row>
                      </div>
                    ))}
                    <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />} block className="crm-kyc-add-doc">
                      Add Risk Factor
                    </Button>
                  </>
                )}
              </Form.List>
            </div>

            <div className="crm-action-drawer-section">
              <div className="crm-action-drawer-section-title">Risk Assessments</div>
              <Form.List name="riskAssessments">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...rest }) => (
                      <div key={key} className="crm-sublist-row">
                        <Row gutter={[8, 0]} align="top">
                          <Col xs={24} md={5}>
                            <Form.Item {...rest} name={[name, 'score']} label="Score">
                              <Input type="number" placeholder="0" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={7}>
                            <Form.Item {...rest} name={[name, 'riskLevel']} label="Level">
                              <Select options={[{ label: 'Low', value: 'LOW' }, { label: 'Medium', value: 'MEDIUM' }, { label: 'High', value: 'HIGH' }]} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={11}>
                            <Form.Item {...rest} name={[name, 'assessedBy']} label="Assessed By (UUID)" rules={[uuidRule('Assessed By')]}>
                              <Input placeholder="Agent UUID" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={12}>
                            <Form.Item {...rest} name={[name, 'assessedAt']} label="Assessed At">
                              <Input type="datetime-local" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={11}>
                            <div style={{ paddingTop: 4 }}>
                              <MinusCircleOutlined className="crm-kyc-doc-remove" onClick={() => remove(name)} />
                            </div>
                          </Col>
                        </Row>
                      </div>
                    ))}
                    <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />} block className="crm-kyc-add-doc">
                      Add Assessment
                    </Button>
                  </>
                )}
              </Form.List>
            </div>

            <div className="crm-action-drawer-section">
              <div className="crm-action-drawer-section-title">Assignment</div>
              <Row gutter={[12, 0]}>
                <Col xs={24}>
                  <Form.Item label="Organization ID" name="organizationId" rules={[uuidRule('Organization ID')]}>
                    <Input placeholder="UUID of owning organization" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item label="Assigned Agent ID" name="assignedAgentId" rules={[uuidRule('Assigned Agent ID')]}>
                    <Input placeholder="UUID of responsible agent" />
                  </Form.Item>
                </Col>
              </Row>
              <div className="crm-sublist-label">Agent Assignments</div>
              <Form.List name="agentAssignments">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...rest }) => (
                      <div key={key} className="crm-sublist-row">
                        <Row gutter={[8, 0]} align="top">
                          <Col xs={24} md={11}>
                            <Form.Item {...rest} name={[name, 'agentId']} label="Agent ID" rules={[uuidRule('Agent ID')]}>
                              <Input placeholder="UUID" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={11}>
                            <Form.Item {...rest} name={[name, 'assignedAt']} label="Assigned At">
                              <Input type="datetime-local" />
                            </Form.Item>
                          </Col>
                          <Col xs={20} md={11}>
                            <Form.Item {...rest} name={[name, 'isActive']} label="Active">
                              <Select options={[{ label: 'Yes', value: true }, { label: 'No', value: false }]} />
                            </Form.Item>
                          </Col>
                          <Col xs={4} md={1} style={{ paddingTop: 30 }}>
                            <MinusCircleOutlined className="crm-kyc-doc-remove" onClick={() => remove(name)} />
                          </Col>
                        </Row>
                      </div>
                    ))}
                    <Button type="dashed" onClick={() => add({ isActive: true, assignedAt: new Date().toISOString().slice(0, 16) })} icon={<PlusOutlined />} block className="crm-kyc-add-doc">
                      Add Agent Assignment
                    </Button>
                  </>
                )}
              </Form.List>
            </div>
          </Form>
        )}
      </Drawer>

      {/* ── KYC Review Drawer ─────────────────────────────── */}
      <Drawer
        title={
          <div className="crm-action-drawer-title">
            <SafetyCertificateOutlined className="crm-action-drawer-icon kyc" />
            <div>
              <div>KYC Review</div>
              {kycClient && (
                <div className="crm-action-drawer-sub">
                  {kycClient.fullName}
                  <Tag
                    color={kycClient.clientType === 'CORPORATE' ? 'geekblue' : 'cyan'}
                    style={{ marginLeft: 8, fontSize: 10 }}
                  >
                    {kycClient.clientType === 'CORPORATE' ? 'Corporate' : 'Individual'}
                  </Tag>
                </div>
              )}
            </div>
          </div>
        }
        open={kycDrawerOpen}
        onClose={() => setKycDrawerOpen(false)}
        width={screens.xs ? '100%' : screens.md ? 660 : 720}
        destroyOnHidden
        className="crm-drawer"
        extra={
          kycPanelMode === 'view' ? (
            <Space>
              {kycLastRecord && (
                <Button
                  onClick={() => {
                    setKycEditExisting(true);
                    kycForm.setFieldsValue({
                      status: (kycLastValues?.status ?? 'PENDING') as KycFormValues['status'],
                      riskFlag: (kycLastValues?.riskFlag ?? 'NORMAL') as KycFormValues['riskFlag'],
                      remarks: kycLastValues?.remarks ?? '',
                      verifiedBy: kycLastValues?.verifiedBy ?? '',
                      verifiedAt: kycLastValues?.verifiedAt ?? '',
                      documents: kycLastValues?.documents ?? [],
                    });
                    setKycPanelMode('edit');
                  }}
                >
                  Edit Existing
                </Button>
              )}
              <Button
                icon={<PlusOutlined />}
                onClick={() => {
                  setKycEditExisting(false);
                  kycForm.resetFields();
                  kycForm.setFieldsValue({
                    status: 'PENDING',
                    riskFlag: 'NORMAL',
                    remarks: '',
                    verifiedBy: '',
                    verifiedAt: '',
                    documents: [],
                  });
                  setKycLastRecord(null);
                  setKycLastValues(null);
                  setKycPanelMode('edit');
                }}
              >
                New Submission
              </Button>
            </Space>
          ) : (
            <Button onClick={() => setKycDrawerOpen(false)}>Cancel</Button>
          )
        }
        footer={
          kycPanelMode === 'edit' ? (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={() => {
                if (kycLastValues) {
                  setKycPanelMode('view');
                  setKycEditExisting(false);
                } else {
                  setKycDrawerOpen(false);
                }
              }}>
                Cancel
              </Button>
              <Button type="primary" loading={savingKyc} onClick={() => kycForm.submit()}>
                {kycEditExisting ? 'Update KYC Record' : 'Submit KYC'}
              </Button>
            </div>
          ) : null
        }
      >
        <Spin spinning={loadingKyc} style={{ minHeight: 200 }}>
        {/* ─ VIEW mode ─ */}
        {!loadingKyc && kycPanelMode === 'view' && kycLastValues && (
          <div className="crm-panel-view">
            {/* Status banner */}
            <div className={`crm-kyc-status-banner crm-kyc-status-${(kycLastValues.status ?? 'PENDING').toLowerCase()}`}>
              <SafetyCertificateOutlined style={{ fontSize: 22, marginRight: 10 }} />
              <div>
                <div className="crm-kyc-status-banner-label">KYC Status</div>
                <div className="crm-kyc-status-banner-value">{kycLastValues.status}</div>
              </div>
              <div className="crm-kyc-status-banner-right">
                <Tag color={kycLastValues.riskFlag === 'SUSPICIOUS' ? 'error' : 'success'} style={{ fontSize: 12 }}>
                  {kycLastValues.riskFlag === 'SUSPICIOUS' ? 'Suspicious' : 'Normal Risk'}
                </Tag>
              </div>
            </div>

            {kycLastRecord?.id && (
              <div className="crm-panel-view-section">
                <div className="crm-panel-view-section-title">Record Reference</div>
                <div className="crm-panel-view-grid">
                  <ViewField label="KYC Record ID" value={kycLastRecord.id} full />
                </div>
              </div>
            )}

            <div className="crm-panel-view-section">
              <div className="crm-panel-view-section-title">Review Decision</div>
              <div className="crm-panel-view-grid">
                <ViewField label="Status" value={kycLastValues.status} />
                <ViewField label="Risk Flag" value={kycLastValues.riskFlag} />
                <ViewField label="Remarks" value={kycLastValues.remarks} full />
              </div>
            </div>

            {(kycLastValues.documents ?? []).length > 0 && (
              <div className="crm-panel-view-section">
                <div className="crm-panel-view-section-title">
                  Supporting Documents ({kycLastValues.documents.length})
                </div>
                {kycLastValues.documents.map((doc, i) => (
                  <div key={i} className="crm-panel-list-item">
                    <div className="crm-panel-doc-header">
                      <span className="crm-panel-doc-type">{doc.documentType || 'Document'}</span>
                      <Tag color={doc.status === 'VERIFIED' ? 'success' : doc.status === 'REJECTED' ? 'error' : 'warning'} style={{ fontSize: 10 }}>
                        {doc.status || 'PENDING'}
                      </Tag>
                      {doc.isVerified && <Tag color="success" style={{ fontSize: 10 }}>Verified</Tag>}
                    </div>
                    <div className="crm-panel-view-grid" style={{ marginTop: 6 }}>
                      <ViewField label="File Name" value={doc.fileName} />
                      <ViewField label="MIME Type" value={doc.mimeType} />
                      <ViewField label="File Size" value={doc.fileSize ? `${(Number(doc.fileSize) / 1024).toFixed(1)} KB` : undefined} />
                      <ViewField label="Issue Date" value={doc.issueDate ? prettyDate(doc.issueDate) : undefined} />
                      <ViewField label="Expiry Date" value={doc.expiryDate ? prettyDate(doc.expiryDate) : undefined} />
                      <ViewField label="Uploaded By" value={doc.uploadedBy} />
                      <ViewField label="File URL" value={doc.fileUrl} full />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─ EDIT mode ─ */}
        {!loadingKyc && kycPanelMode === 'edit' && (
          <Form form={kycForm} layout="vertical" onFinish={handleKycSave}>
            <div className="crm-action-drawer-section">
              <div className="crm-action-drawer-section-title">Review Decision</div>
              <Row gutter={[12, 0]}>
                <Col xs={24} md={12}>
                  <Form.Item label="KYC Status" name="status" rules={[{ required: true, message: 'Status is required' }]}>
                    <Select options={[
                      { label: 'Pending', value: 'PENDING' },
                      { label: 'Verified', value: 'VERIFIED' },
                      { label: 'Rejected', value: 'REJECTED' },
                    ]} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item label="Risk Flag" name="riskFlag">
                    <Select options={[
                      { label: 'Normal', value: 'NORMAL' },
                      { label: 'Suspicious', value: 'SUSPICIOUS' },
                    ]} />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item label="Remarks" name="remarks">
                    <Input.TextArea rows={3} placeholder="Review notes, reason for approval or rejection..." />
                  </Form.Item>
                </Col>
                {kycEditExisting && (
                  <>
                    <Col xs={24} md={12}>
                      <Form.Item label="Verified By (UUID)" name="verifiedBy" rules={[uuidRule('Verified By')]}>
                        <Input placeholder="55555555-5555-5555-5555-555555555555" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item label="Verified At" name="verifiedAt" rules={[isoDateRule('Verified At')]}>
                        <Input type="datetime-local" />
                      </Form.Item>
                    </Col>
                  </>
                )}
              </Row>
            </div>

            {!kycEditExisting && (
            <div className="crm-action-drawer-section">
              <div className="crm-action-drawer-section-title">Supporting Documents</div>
              <Form.List name="documents">
                {(fields, { add, remove }) => (
                  <>
                    {fields.map(({ key, name, ...restField }) => (
                      <div key={key} className="crm-kyc-doc-row">
                        <div className="crm-kyc-doc-row-header">
                          <span className="crm-kyc-doc-row-label">Document {name + 1}</span>
                          <MinusCircleOutlined className="crm-kyc-doc-remove" onClick={() => remove(name)} />
                        </div>
                        <Row gutter={[8, 0]}>
                          <Col xs={24} md={12}>
                            <Form.Item {...restField} name={[name, 'documentType']} label="Document Type">
                              <Select
                                placeholder="Select type"
                                options={
                                  kycClient?.clientType === 'CORPORATE'
                                    ? [
                                        { label: 'BRN Certificate', value: 'brn_certificate' },
                                        { label: 'VAT Certificate', value: 'vat_certificate' },
                                        { label: 'Memorandum of Association', value: 'moa' },
                                        { label: 'Shareholder Register', value: 'shareholder_register' },
                                      ]
                                    : [
                                        { label: 'NIC Card', value: 'nic' },
                                        { label: 'Passport', value: 'passport' },
                                        { label: 'Driving Licence', value: 'driving_license' },
                                      ]
                                }
                              />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={12}>
                            <Form.Item {...restField} name={[name, 'fileName']} label="File Name">
                              <Input placeholder="passport-front.jpg" />
                            </Form.Item>
                          </Col>
                          <Col xs={24}>
                            <Form.Item {...restField} name={[name, 'fileUrl']} label="File URL" rules={[{ required: true, message: 'File URL is required' }]}>
                              <Input placeholder="https://storage.example.com/clients/123/doc.pdf" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={12}>
                            <Form.Item {...restField} name={[name, 'mimeType']} label="MIME Type">
                              <Select
                                placeholder="image/jpeg"
                                options={[
                                  { label: 'JPEG Image', value: 'image/jpeg' },
                                  { label: 'PNG Image', value: 'image/png' },
                                  { label: 'PDF Document', value: 'application/pdf' },
                                ]}
                                allowClear
                              />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item {...restField} name={[name, 'fileSize']} label="Size (bytes)">
                              <Input type="number" placeholder="245001" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={6}>
                            <Form.Item {...restField} name={[name, 'status']} label="Doc Status">
                              <Select options={[
                                { label: 'Pending', value: 'PENDING' },
                                { label: 'Verified', value: 'VERIFIED' },
                                { label: 'Rejected', value: 'REJECTED' },
                              ]} />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={8}>
                            <Form.Item {...restField} name={[name, 'issueDate']} label="Issue Date">
                              <Input type="date" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={8}>
                            <Form.Item {...restField} name={[name, 'expiryDate']} label="Expiry Date">
                              <Input type="date" />
                            </Form.Item>
                          </Col>
                          <Col xs={24} md={8}>
                            <Form.Item {...restField} name={[name, 'isVerified']} label="Verified?">
                              <Select options={[{ label: 'Yes', value: true }, { label: 'No', value: false }]} />
                            </Form.Item>
                          </Col>
                        </Row>
                      </div>
                    ))}
                    <Button
                      type="dashed"
                      onClick={() => add({ status: 'PENDING', isVerified: false })}
                      icon={<PlusOutlined />}
                      block
                      className="crm-kyc-add-doc"
                    >
                      Add Document
                    </Button>
                  </>
                )}
              </Form.List>
            </div>
            )}
          </Form>
        )}
        </Spin>
      </Drawer>
    </div>
  );
};

export default CRM;
