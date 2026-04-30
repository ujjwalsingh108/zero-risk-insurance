import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Drawer,
  Form,
  Grid,
  Input,
  Pagination,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  message,
  notification,
} from 'antd';
import type { Rule } from 'antd/es/form';
import type { ColumnsType } from 'antd/es/table';
import {
  EditOutlined,
  EyeOutlined,
  ReloadOutlined,
  SearchOutlined,
  StopOutlined,
  UserAddOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { ApiError, createClient, fetchClientById, fetchClients, fetchDocumentTypes, fetchRiskFactors, updateClient } from '../../api';
import type { Client, ClientStatus, CreateClientPayload, DocumentType, RiskFactor, RiskRating } from '../../api/types';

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

const prettyDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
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

const fallbackClients: CRMClient[] = [
  {
    id: 'crm-001',
    fullName: 'Sarah Imaan',
    email: 'sarah.imaan@business.mu',
    phone: '+230 5850 1200',
    clientType: 'INDIVIDUAL',
    status: 'ACTIVE',
    kycStatus: 'VERIFIED',
    riskRating: 'LOW',
    riskScore: 18,
    isActive: true,
    companyName: 'Retail Banking',
    occupation: 'Relationship Manager',
    city: 'Curepipe',
    country: 'Mauritius',
    source: 'Website',
    organizationId: '',
    assignedAgentId: '',
    nextOfKinName: 'Imaan Partner',
    nextOfKinRelationship: 'Spouse',
    createdAt: new Date('2025-09-18').toISOString(),
    sourceChannel: 'Portal',
    lastInteraction: new Date('2026-04-22').toISOString(),
  },
  {
    id: 'crm-002',
    fullName: 'ABC Services Ltd',
    email: 'accounts@abcservices.mu',
    phone: '+230 5255 3333',
    clientType: 'CORPORATE',
    status: 'ACTIVE',
    kycStatus: 'PENDING',
    riskRating: 'MEDIUM',
    riskScore: 33,
    isActive: true,
    companyName: 'ABC Services Ltd',
    occupation: 'Facilities Management',
    city: 'Quatre Bornes',
    country: 'Mauritius',
    source: 'Broker Referral',
    organizationId: '',
    assignedAgentId: '',
    nextOfKinName: '',
    nextOfKinRelationship: '',
    createdAt: new Date('2025-12-04').toISOString(),
    sourceChannel: 'Broker',
    lastInteraction: new Date('2026-04-11').toISOString(),
  },
  {
    id: 'crm-003',
    fullName: 'Andrassen Venkatasamy',
    email: 'andrassen.v@zr-client.mu',
    phone: '+230 5768 9010',
    clientType: 'INDIVIDUAL',
    status: 'INACTIVE',
    kycStatus: 'REJECTED',
    riskRating: 'HIGH',
    riskScore: 72,
    isActive: false,
    companyName: 'Independent',
    occupation: 'Transport Operator',
    city: 'Flacq',
    country: 'Mauritius',
    source: 'Branch Walk-in',
    organizationId: '',
    assignedAgentId: '',
    nextOfKinName: '',
    nextOfKinRelationship: '',
    createdAt: new Date('2025-07-22').toISOString(),
    sourceChannel: 'Branch',
    lastInteraction: new Date('2026-03-02').toISOString(),
  },
];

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

const CRM: React.FC = () => {
  const screens = useBreakpoint();
  const isCompact = !screens.lg;
  const isMobile = !screens.md;
  const isNarrow = !screens.xl;
  const [clients, setClients] = useState<CRMClient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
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
  const [riskFactors, setRiskFactors] = useState<RiskFactor[]>([]);
  const [documentTypes, setDocumentTypes] = useState<DocumentType[]>([]);
  const [form] = Form.useForm<ClientFormValues>();

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchClients({
        clientType: typeFilter === 'ALL' ? undefined : typeFilter,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        riskLevel: riskFilter === 'ALL' ? undefined : riskFilter,
        organizationId: organizationFilter.trim() || undefined,
        assignedAgentId: assignedAgentFilter.trim() || undefined,
        kycStatus: kycFilter === 'ALL' ? undefined : kycFilter,
      });
      const mapped = data.map(toCRMClient);
      setClients(mapped.length ? mapped : fallbackClients);
    } catch (err) {
      setClients(fallbackClients);
      setError(err instanceof Error ? err.message : 'Unable to load clients');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, kycFilter, statusFilter, riskFilter, organizationFilter, assignedAgentFilter]);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [riskFactorData, documentTypeData] = await Promise.all([
          fetchRiskFactors(),
          fetchDocumentTypes('KYC'),
        ]);
        setRiskFactors(riskFactorData);
        setDocumentTypes(documentTypeData);
      } catch {
        // Keep manual fallback inputs/select values if lookups fail.
      }
    };

    void loadLookups();
  }, []);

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
    });
  }, [clients, search, typeFilter, kycFilter, statusFilter, riskFilter, organizationFilter, assignedAgentFilter, sourceFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, kycFilter, statusFilter, riskFilter, organizationFilter, assignedAgentFilter, sourceFilter]);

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
    setDrawerOpen(true);
  };

  const openClientDrawer = async (client: CRMClient, mode: DrawerMode) => {
    setDrawerMode(mode);
    setActiveClient(client);

    try {
      const fullClient = await fetchClientById(client.id);
      form.setFieldsValue(toFormValuesFromClient(fullClient));
    } catch {
      const [firstName = '', ...rest] = client.fullName.split(' ');
      form.setFieldsValue({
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
      });
      message.warning('Loaded basic client profile. Full details could not be fetched.');
    }
    setDrawerOpen(true);
  };

  const toggleClientStatus = async (client: CRMClient) => {
    const nextStatus: ClientStatus = client.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    try {
      await updateClient(client.id, { status: nextStatus });
      setClients((prev) => prev.map((row) => (
        row.id === client.id ? { ...row, status: nextStatus, isActive: nextStatus === 'ACTIVE' } : row
      )));
      await loadClients();
      message.success(`${client.fullName} marked as ${nextStatus.toLowerCase()}`);
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Unable to update client status');
    }
  };

  const handleSave = async (values: ClientFormValues) => {
    try {
      setSaving(true);

      const nowIso = new Date().toISOString();

      const payload: CreateClientPayload = {
        clientType: normalizeClientType(values.clientType),
        organizationId: values.organizationId?.trim() || undefined,
        source: values.source?.trim() || 'Website',
        status: normalizeClientStatus(values.status),
        riskLevel: normalizeRiskLevel(values.riskLevel),
        riskScore: values.riskScore,
        assignedAgentId: values.assignedAgentId?.trim() || undefined,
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
        relationships: optionalText(values.nextOfKinName) ? [{
          type: 'NEXT_OF_KIN',
          name: optionalText(values.nextOfKinName),
          relationship: optionalText(values.nextOfKinRelationship),
          address: optionalText(values.nextOfKinAddress),
          phone: optionalText(values.nextOfKinPhone),
          email: optionalText(values.nextOfKinEmail),
        }] : [],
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
        ? await createClient(payload)
        : await updateClient(activeClient!.id, payload);

      const mappedSaved = toCRMClient(saved);

      setClients((prev) => {
        if (drawerMode === 'create') return [mappedSaved, ...prev];
        return prev.map((row) => (row.id === mappedSaved.id ? mappedSaved : row));
      });

      await loadClients();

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
      title: 'Actions',
      key: 'actions',
      width: 190,
      render: (_, row) => (
        <Space size={6} className="crm-row-actions">
          <Button size="small" icon={<EyeOutlined />} onClick={() => openClientDrawer(row, 'view')}>
            {isCompact ? '' : 'View'}
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openClientDrawer(row, 'edit')}>
            {isCompact ? '' : 'Edit'}
          </Button>
          <Button size="small" danger={row.isActive} icon={row.isActive ? <StopOutlined /> : <UserSwitchOutlined />} onClick={() => toggleClientStatus(row)}>
            {isCompact ? '' : row.isActive ? 'Disable' : 'Enable'}
          </Button>
        </Space>
      ),
    },
  ];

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
              setSearch('');
              setTypeFilter('ALL');
              setKycFilter('ALL');
              setStatusFilter('ALL');
              setRiskFilter('ALL');
              setOrganizationFilter('');
              setAssignedAgentFilter('');
              setSourceFilter('ALL');
            }}
          >
            Reset Filters
          </Button>
          <Button type="primary" icon={<UserAddOutlined />} onClick={openCreateDrawer}>Create Client</Button>
        </Space>
      </div>

      {error && (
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

      <div className="crm-toolbar">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          allowClear
          prefix={<SearchOutlined />}
          className="crm-search"
          placeholder="Search name, email, phone, or company"
        />
        <Select className="crm-filter" value={typeFilter} onChange={setTypeFilter} options={[
          { label: 'All Types', value: 'ALL' },
          { label: 'Individual', value: 'INDIVIDUAL' },
          { label: 'Corporate', value: 'CORPORATE' },
        ]} />
        <Select className="crm-filter" value={kycFilter} onChange={setKycFilter} options={[
          { label: 'All KYC', value: 'ALL' },
          { label: 'Verified', value: 'VERIFIED' },
          { label: 'Pending', value: 'PENDING' },
          { label: 'Rejected', value: 'REJECTED' },
        ]} />
        <Select className="crm-filter" value={statusFilter} onChange={setStatusFilter} options={[
          { label: 'All Statuses', value: 'ALL' },
          { label: 'Active', value: 'ACTIVE' },
          { label: 'Inactive', value: 'INACTIVE' },
          { label: 'Blacklisted', value: 'BLACKLISTED' },
        ]} />
        <Select className="crm-filter" value={riskFilter} onChange={setRiskFilter} options={[
          { label: 'All Risks', value: 'ALL' },
          { label: 'Low', value: 'LOW' },
          { label: 'Medium', value: 'MEDIUM' },
          { label: 'High', value: 'HIGH' },
        ]} />
        <Select className="crm-filter" value={sourceFilter} onChange={setSourceFilter} options={[
          { label: 'All Sources', value: 'ALL' },
          { label: 'Portal', value: 'Portal' },
          { label: 'Broker', value: 'Broker' },
          { label: 'Branch', value: 'Branch' },
          { label: 'Campaign', value: 'Campaign' },
        ]} />
        <Input
          value={organizationFilter}
          onChange={(e) => setOrganizationFilter(e.target.value)}
          className="crm-filter"
          placeholder="Organization ID"
          allowClear
        />
        <Input
          value={assignedAgentFilter}
          onChange={(e) => setAssignedAgentFilter(e.target.value)}
          className="crm-filter"
          placeholder="Assigned Agent ID"
          allowClear
        />
      </div>

      {loading ? (
        <div className="section-card" style={{ padding: 36, textAlign: 'center' }}>
          <Spin size="large" />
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

                <Space className="crm-mobile-actions" size={8}>
                  <Button size="small" icon={<EyeOutlined />} onClick={() => openClientDrawer(row, 'view')}>View</Button>
                  <Button size="small" icon={<EditOutlined />} onClick={() => openClientDrawer(row, 'edit')}>Edit</Button>
                  <Button
                    size="small"
                    danger={row.isActive}
                    icon={row.isActive ? <StopOutlined /> : <UserSwitchOutlined />}
                    onClick={() => toggleClientStatus(row)}
                  >
                    {row.isActive ? 'Disable' : 'Enable'}
                  </Button>
                </Space>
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
            scroll={isNarrow ? { x: 980 } : undefined}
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
            <Space>
              <Button onClick={() => setDrawerOpen(false)}>Cancel</Button>
              <Button type="primary" loading={saving} htmlType="submit" form="crm-client-form">
                {drawerMode === 'create' ? 'Create Profile' : 'Save Changes'}
              </Button>
            </Space>
          ) : undefined
        }
      >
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
          <FormSection title="Workflow Controls" subtitle="Client lifecycle, assignment, and organization mapping">
            <Col xs={24} md={8}>
              <Form.Item label="Status" name="status" rules={[{ required: true }]}>
                <Select options={[
                  { label: 'Active', value: 'ACTIVE' },
                  { label: 'Inactive', value: 'INACTIVE' },
                  { label: 'Blacklisted', value: 'BLACKLISTED' },
                ]} />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Source" name="source" rules={[{ required: true }]}>
                <Input placeholder="Website / Branch / Broker" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Risk Score" name="riskScore">
                <Input type="number" placeholder="0 - 100" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Organization ID" name="organizationId" rules={[uuidRule('Organization ID')]}>
                <Input placeholder="UUID" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Assigned Agent ID" name="assignedAgentId" rules={[uuidRule('Assigned Agent ID')]}>
                <Input placeholder="UUID" />
              </Form.Item>
            </Col>
          </FormSection>

          <FormSection title="Identity" subtitle="Core profile attributes for onboarding and policy eligibility">
            <Col xs={24} md={12}>
              <Form.Item label="First Name" name="firstName" rules={[{ required: true, message: 'First name is required' }]}>
                <Input placeholder="Enter first name" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Middle Name" name="middleName">
                <Input placeholder="Enter middle name" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Last Name" name="lastName" rules={[{ required: true, message: 'Last name is required' }]}>
                <Input placeholder="Enter last name" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Client Type" name="clientType" rules={[{ required: true }]}>
                <Select options={[{ label: 'Individual', value: 'INDIVIDUAL' }, { label: 'Corporate', value: 'CORPORATE' }]} />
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

          <FormSection title="Contact Channels" subtitle="Primary and secondary communication endpoints">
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
              <Form.Item label="WhatsApp / Alternate" name="alternatePhone">
                <Input placeholder="Optional alternate contact" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Website" name="website">
                <Input placeholder="https://..." />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="KYC Status" name="kycStatus" rules={[{ required: true }]}>
                <Select options={[
                  { label: 'Pending', value: 'PENDING' },
                  { label: 'Verified', value: 'VERIFIED' },
                  { label: 'Rejected', value: 'REJECTED' },
                ]} />
              </Form.Item>
            </Col>
          </FormSection>

          <FormSection title="Professional Snapshot" subtitle="Employment or company context for underwriting operations">
            <Col xs={24} md={12}>
              <Form.Item label="Corporate Name" name="corporateName">
                <Input placeholder="Legal company name" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Role / Occupation" name="occupation">
                <Input placeholder="Role or job title" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="Industry" name="industry">
                <Input placeholder="Sector or business type" />
              </Form.Item>
            </Col>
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
              <Form.Item label="Trade Name" name="tradeName">
                <Input placeholder="Trading / brand name" />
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

          <FormSection title="Address" subtitle="Location details for policy documents and claims correspondence">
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
              <Form.Item label="Address Line" name="addressLine1">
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

          <FormSection title="Next Of Kin" subtitle="Relationship details for emergency and compliance records">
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

          <FormSection title="KYC & Documents" subtitle="Initial KYC record, linked evidence, and verification pipeline">
            <Col xs={24} md={12}>
              <Form.Item label="KYC Remarks" name="kycRemarks">
                <Input placeholder="Initial KYC" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="KYC Risk Flag" name="kycRiskFlag">
                <Select options={[
                  { label: 'Normal', value: 'NORMAL' },
                  { label: 'Suspicious', value: 'SUSPICIOUS' },
                ]} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="KYC Document Type" name="kycDocumentType">
                <Input placeholder="passport" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label="KYC Document URL" name="kycDocumentUrl">
                <Input placeholder="https://storage/doc1.pdf" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Risk Factor ID" name="riskFactorId" rules={[uuidRule('Risk Factor ID')]}>
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select risk factor"
                  options={riskFactors.map((factor) => ({
                    label: `${factor.name}${factor.code ? ` (${factor.code})` : ''}`,
                    value: factor.id,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Risk Factor Value" name="riskFactorValue">
                <Input placeholder="Yes" />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label="Risk Factor Score" name="riskFactorScore">
                <Input type="number" placeholder="10" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="Document Type" name="documentType">
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select document type"
                  options={documentTypes.map((docType) => ({
                    label: docType.name,
                    value: docType.code || docType.name,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="Category" name="documentCategory">
                <Select options={[
                  { label: 'KYC', value: 'KYC' },
                  { label: 'Legal', value: 'LEGAL' },
                  { label: 'Financial', value: 'FINANCIAL' },
                  { label: 'Insurance', value: 'INSURANCE' },
                  { label: 'Other', value: 'OTHER' },
                ]} />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="File Name" name="documentFileName">
                <Input placeholder="passport.pdf" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="File URL" name="documentFileUrl">
                <Input placeholder="https://storage/passport.pdf" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="MIME Type" name="documentMimeType">
                <Input placeholder="application/pdf" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="File Size (bytes)" name="documentFileSize">
                <Input type="number" placeholder="204800" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="Issue Date" name="documentIssueDate" rules={[isoDateRule('Issue Date')]}>
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="Expiry Date" name="documentExpiryDate" rules={[isoDateRule('Expiry Date')]}>
                <Input type="date" />
              </Form.Item>
            </Col>
          </FormSection>
        </Form>
      </Drawer>
    </div>
  );
};

export default CRM;
