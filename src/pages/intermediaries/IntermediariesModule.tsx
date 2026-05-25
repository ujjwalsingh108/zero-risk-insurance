import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Drawer,
  Dropdown,
  Empty,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Result,
  Row,
  Select,
  Skeleton,
  Space,
  Statistic,
  Steps,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import type { MenuProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ApartmentOutlined,
  CheckCircleOutlined,
  EllipsisOutlined,
  ExclamationCircleOutlined,
  PauseCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  RetweetOutlined,
  SearchOutlined,
  SyncOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  createIntermediary,
  createIntermediaryCommission,
  createIntermediaryLicense,
  createIntermediaryTransfer,
  fetchIntermediaries,
  fetchIntermediaryActiveCommissions,
  fetchIntermediaryById,
  fetchIntermediaryCommissionHistory,
  fetchIntermediaryCommissionReport,
  fetchIntermediaryLicenses,
  fetchIntermediaryPortfolioPolicies,
  fetchIntermediaryPortfolioSummary,
  fetchIntermediaryTransferById,
  fetchIntermediaryTransfers,
  updateIntermediary,
  updateIntermediaryStatus,
  type IntermediaryDirectoryFilters,
} from '../../api/intermediaries';
import { ApiError, fetchUsers, toNumber } from '../../api';
import type {
  CreateIntermediaryCommissionPayload,
  CreateIntermediaryLicensePayload,
  CreateIntermediaryPayload,
  CreatePortfolioTransferPayload,
  InsuranceBusinessClass,
  Intermediary,
  IntermediaryCommissionRate,
  IntermediaryLicense,
  IntermediaryStatus,
  IntermediaryType,
  PolicyStatus,
  PortfolioTransferRecord,
  TransferScope,
  UpdateIntermediaryPayload,
  UpdateIntermediaryStatusPayload,
  User,
} from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { InlineForbidden } from '../../auth/ProtectedRoute';
import ProtectedAction from '../../auth/ProtectedAction';
import './intermediaries.css';

const { Title, Text } = Typography;

const intermediaryTypeOptions: IntermediaryType[] = ['BROKER', 'AGENT'];
const intermediaryStatusOptions: IntermediaryStatus[] = ['ACTIVE', 'PENDING_APPROVAL', 'SUSPENDED', 'INACTIVE'];
const quickStatusChips: Array<'ALL' | IntermediaryStatus> = ['ALL', 'ACTIVE', 'PENDING_APPROVAL', 'SUSPENDED', 'INACTIVE'];
const businessClassOptions: InsuranceBusinessClass[] = ['MOTOR', 'FIRE', 'ENGINEERING', 'MARINE', 'HEALTH', 'TRAVEL', 'PROPERTY', 'COMMERCIAL'];
const policyStatusFilters: Array<'ALL' | PolicyStatus> = ['ALL', 'ACTIVE', 'EXPIRED', 'CANCELLED', 'PENDING'];
const transferScopeOptions: TransferScope[] = ['POLICY_ONLY', 'CLIENT_AND_POLICY'];

interface IntermediariesModuleProps {
  defaultTab?: 'directory' | 'transfers';
}

interface IntermediaryFormValues {
  code: string;
  type: IntermediaryType;
  status?: IntermediaryStatus;
  legalName: string;
  displayName?: string;
  fscNumber?: string;
  registrationNumber?: string;
  taxId?: string;
  contactEmail?: string;
  contactPhone?: string;
  region?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  country?: string;
  userId?: string;
  metadataText?: string;
}

interface StatusFormValues {
  reason?: string;
}

interface TransferWizardValues {
  sourceIntermediaryId: string;
  targetIntermediaryId: string;
  transferScope: TransferScope;
  policyIds: string[];
  notes?: string;
  clientReferencesText?: string;
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function money(value: unknown): string {
  const parsed = toNumber(value);
  return new Intl.NumberFormat('en-MU', {
    style: 'currency',
    currency: 'MUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(parsed);
}

function shortDate(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function longDateTime(value?: string | null): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function normalizeApiError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error) return error.message;
  return fallback;
}

function mapFieldValidationErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError)) return {};
  const payload = error.payload as { message?: unknown } | undefined;
  const raw = payload?.message;
  const messages = typeof raw === 'string'
    ? [raw]
    : Array.isArray(raw)
      ? raw.filter((entry): entry is string => typeof entry === 'string')
      : [];

  const fields: Record<string, string[]> = {};
  for (const line of messages) {
    const text = line.toLowerCase();
    if (text.includes('code')) fields.code = [...(fields.code ?? []), line];
    if (text.includes('legalname') || text.includes('legal name')) fields.legalName = [...(fields.legalName ?? []), line];
    if (text.includes('displayname') || text.includes('display name')) fields.displayName = [...(fields.displayName ?? []), line];
    if (text.includes('type')) fields.type = [...(fields.type ?? []), line];
    if (text.includes('status')) fields.status = [...(fields.status ?? []), line];
    if (text.includes('contactemail') || text.includes('contact email')) fields.contactEmail = [...(fields.contactEmail ?? []), line];
    if (text.includes('contactphone') || text.includes('contact phone')) fields.contactPhone = [...(fields.contactPhone ?? []), line];
    if (text.includes('region')) fields.region = [...(fields.region ?? []), line];
    if (text.includes('userid') || text.includes('user id')) fields.userId = [...(fields.userId ?? []), line];
  }

  if (error.status === 409) {
    fields.code = [...(fields.code ?? []), error.message];
  }

  return fields;
}

function statusColor(status: IntermediaryStatus): string {
  if (status === 'ACTIVE') return 'success';
  if (status === 'PENDING_APPROVAL') return 'warning';
  if (status === 'SUSPENDED') return 'processing';
  return 'default';
}

function statusLabel(status: IntermediaryStatus): string {
  if (status === 'PENDING_APPROVAL') return 'Pending Approval';
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function getCount(intermediary: Intermediary, key: 'licensesCount' | 'policiesCount' | 'commissionRatesCount'): number {
  const value = intermediary[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function buildLinkedUserMap(users: User[] | undefined): Record<string, User> {
  const map: Record<string, User> = {};
  for (const user of users ?? []) {
    map[user.id] = user;
  }
  return map;
}

function linkedUserLabel(intermediary: Intermediary, usersMap: Record<string, User>): string {
  const linked = intermediary.userId ? usersMap[intermediary.userId] : undefined;
  if (linked) return `${linked.firstName} ${linked.lastName}`.trim();
  if (intermediary.user?.firstName || intermediary.user?.lastName) {
    return `${intermediary.user?.firstName ?? ''} ${intermediary.user?.lastName ?? ''}`.trim();
  }
  if (intermediary.user?.email) return intermediary.user.email;
  return '-';
}

function parseMetadata(text?: string): Record<string, unknown> | undefined {
  if (!text || !text.trim()) return undefined;
  return JSON.parse(text) as Record<string, unknown>;
}

function parseClientReferences(text?: string): Record<string, string> | undefined {
  if (!text || !text.trim()) return undefined;
  const parsed = JSON.parse(text) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Client references must be a JSON object map');
  }
  const output: Record<string, string> = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (typeof value === 'string') output[key] = value;
  }
  return output;
}

function listFiltersFromKey(queryKey: readonly unknown[]): IntermediaryDirectoryFilters {
  const filters = queryKey[2];
  if (filters && typeof filters === 'object' && !Array.isArray(filters)) {
    return filters as IntermediaryDirectoryFilters;
  }
  return {};
}

function matchesFilters(intermediary: Intermediary, filters: IntermediaryDirectoryFilters): boolean {
  if (filters.type && intermediary.type !== filters.type) return false;
  if (filters.status && intermediary.status !== filters.status) return false;
  if (filters.region && intermediary.region?.toLowerCase() !== filters.region.toLowerCase()) return false;

  if (filters.search) {
    const needle = filters.search.toLowerCase();
    const haystack = [
      intermediary.code,
      intermediary.legalName,
      intermediary.displayName ?? '',
      intermediary.contactEmail ?? '',
      intermediary.region ?? '',
    ].join(' ').toLowerCase();
    if (!haystack.includes(needle)) return false;
  }

  return true;
}

function sortByNewest(items: Intermediary[]): Intermediary[] {
  return [...items].sort((a, b) => {
    const aTime = new Date(a.createdAt).getTime();
    const bTime = new Date(b.createdAt).getTime();
    if (Number.isNaN(aTime) || Number.isNaN(bTime)) return 0;
    return bTime - aTime;
  });
}

function dateBadge(expiryDate?: string | null): React.ReactNode {
  if (!expiryDate) return <Tag>Unknown expiry</Tag>;
  const value = new Date(expiryDate);
  if (Number.isNaN(value.getTime())) return <Tag>{expiryDate}</Tag>;
  const diff = value.getTime() - Date.now();
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  if (days < 0) return <Tag color="error">Expired</Tag>;
  if (days <= 30) return <Tag color="warning">Expires in {days}d</Tag>;
  return <Tag color="success">Valid</Tag>;
}

function buildPatchPayload(values: IntermediaryFormValues, original: Intermediary): UpdateIntermediaryPayload {
  const patch: UpdateIntermediaryPayload = {};
  const nextMetadata = parseMetadata(values.metadataText);

  const maybeUpdate = <K extends keyof UpdateIntermediaryPayload>(key: K, value: UpdateIntermediaryPayload[K], current: UpdateIntermediaryPayload[K]) => {
    if (value !== current) patch[key] = value;
  };

  maybeUpdate('type', values.type, original.type);
  maybeUpdate('status', values.status, original.status);
  maybeUpdate('legalName', values.legalName, original.legalName);
  maybeUpdate('displayName', values.displayName?.trim() || undefined, original.displayName ?? undefined);
  maybeUpdate('fscNumber', values.fscNumber?.trim() || undefined, original.fscNumber ?? undefined);
  maybeUpdate('registrationNumber', values.registrationNumber?.trim() || undefined, original.registrationNumber ?? undefined);
  maybeUpdate('taxId', values.taxId?.trim() || undefined, original.taxId ?? undefined);
  maybeUpdate('contactEmail', values.contactEmail?.trim() || undefined, original.contactEmail ?? undefined);
  maybeUpdate('contactPhone', values.contactPhone?.trim() || undefined, original.contactPhone ?? undefined);
  maybeUpdate('region', values.region?.trim() || undefined, original.region ?? undefined);
  maybeUpdate('addressLine1', values.addressLine1?.trim() || undefined, original.addressLine1 ?? undefined);
  maybeUpdate('addressLine2', values.addressLine2?.trim() || undefined, original.addressLine2 ?? undefined);
  maybeUpdate('city', values.city?.trim() || undefined, original.city ?? undefined);
  maybeUpdate('country', values.country?.trim() || undefined, original.country ?? undefined);
  maybeUpdate('userId', values.userId?.trim() || undefined, original.userId ?? undefined);

  const currentMetadata = original.metadata ?? undefined;
  if (JSON.stringify(currentMetadata) !== JSON.stringify(nextMetadata)) {
    patch.metadata = nextMetadata;
  }

  return patch;
}

const IntermediariesModule: React.FC<IntermediariesModuleProps> = ({ defaultTab = 'directory' }) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const screens = Grid.useBreakpoint();
  const mobile = !screens.md;

  const [moduleTab, setModuleTab] = useState<'directory' | 'transfers'>(defaultTab);
  const [detailTab, setDetailTab] = useState('profile');

  const [filtersDraft, setFiltersDraft] = useState<IntermediaryDirectoryFilters>({
    search: '',
    type: undefined,
    status: undefined,
    region: '',
  });
  const [listFilters, setListFilters] = useState<IntermediaryDirectoryFilters>({
    search: '',
    type: undefined,
    status: undefined,
    region: '',
  });

  const [portfolioSearchDraft, setPortfolioSearchDraft] = useState('');
  const [portfolioSearch, setPortfolioSearch] = useState('');
  const [portfolioStatus, setPortfolioStatus] = useState<'ALL' | PolicyStatus>('ALL');
  const [commissionHistoryClass, setCommissionHistoryClass] = useState<InsuranceBusinessClass | undefined>();

  const [transferAuditSource, setTransferAuditSource] = useState<string | undefined>();
  const [transferAuditTarget, setTransferAuditTarget] = useState<string | undefined>();

  const [selectedIntermediaryId, setSelectedIntermediaryId] = useState<string | null>(null);
  const [selectedTransferId, setSelectedTransferId] = useState<string | null>(null);

  const [filtersDrawerOpen, setFiltersDrawerOpen] = useState(false);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingIntermediary, setEditingIntermediary] = useState<Intermediary | null>(null);

  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [pendingStatusTarget, setPendingStatusTarget] = useState<IntermediaryStatus | null>(null);

  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [commissionModalOpen, setCommissionModalOpen] = useState(false);

  const [transferWizardOpen, setTransferWizardOpen] = useState(false);
  const [transferStep, setTransferStep] = useState(0);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [profileForm] = Form.useForm<IntermediaryFormValues>();
  const [statusForm] = Form.useForm<StatusFormValues>();
  const [licenseForm] = Form.useForm<CreateIntermediaryLicensePayload>();
  const [commissionForm] = Form.useForm<CreateIntermediaryCommissionPayload>();
  const [transferForm] = Form.useForm<TransferWizardValues>();

  const hasModuleAccess = can('INTERMEDIARIES', 'READ')
    || can('COMMISSIONS', 'READ')
    || can('REPORTS', 'READ')
    || can('PORTFOLIO_TRANSFERS', 'READ')
    || can('PORTFOLIO_TRANSFERS', 'MANAGE');

  const usersQuery = useQuery({
    queryKey: ['users', 'directory'],
    queryFn: fetchUsers,
    enabled: hasModuleAccess,
  });

  const listQuery = useQuery({
    queryKey: ['intermediaries', 'list', listFilters],
    queryFn: () => fetchIntermediaries(listFilters),
    enabled: hasModuleAccess,
    select: sortByNewest,
  });

  const selectedIntermediary = useMemo(
    () => listQuery.data?.find((item) => item.id === selectedIntermediaryId) ?? null,
    [listQuery.data, selectedIntermediaryId],
  );

  useEffect(() => {
    if (selectedIntermediaryId) return;
    const first = listQuery.data?.[0];
    if (first?.id) {
      setSelectedIntermediaryId(first.id);
      if (!transferAuditSource) setTransferAuditSource(first.id);
    }
  }, [listQuery.data, selectedIntermediaryId, transferAuditSource]);

  const detailsQuery = useQuery({
    queryKey: ['intermediaries', 'detail', selectedIntermediaryId],
    queryFn: () => fetchIntermediaryById(selectedIntermediaryId!),
    enabled: Boolean(selectedIntermediaryId) && can('INTERMEDIARIES', 'READ'),
  });

  const licensesQuery = useQuery({
    queryKey: ['intermediaries', 'licenses', selectedIntermediaryId],
    queryFn: () => fetchIntermediaryLicenses(selectedIntermediaryId!),
    enabled: Boolean(selectedIntermediaryId) && can('INTERMEDIARIES', 'READ'),
  });

  const activeCommissionsQuery = useQuery({
    queryKey: ['intermediaries', 'commissions', 'active', selectedIntermediaryId],
    queryFn: () => fetchIntermediaryActiveCommissions(selectedIntermediaryId!),
    enabled: Boolean(selectedIntermediaryId) && can('COMMISSIONS', 'READ'),
  });

  const commissionHistoryQuery = useQuery({
    queryKey: ['intermediaries', 'commissions', 'history', selectedIntermediaryId, commissionHistoryClass],
    queryFn: () => fetchIntermediaryCommissionHistory(selectedIntermediaryId!, commissionHistoryClass),
    enabled: Boolean(selectedIntermediaryId) && can('COMMISSIONS', 'READ'),
  });

  const portfolioSummaryQuery = useQuery({
    queryKey: ['intermediaries', 'portfolio', 'summary', selectedIntermediaryId],
    queryFn: () => fetchIntermediaryPortfolioSummary(selectedIntermediaryId!),
    enabled: Boolean(selectedIntermediaryId) && can('REPORTS', 'READ'),
  });

  const portfolioPoliciesQuery = useQuery({
    queryKey: ['intermediaries', 'portfolio', 'policies', selectedIntermediaryId, portfolioStatus, portfolioSearch],
    queryFn: () => fetchIntermediaryPortfolioPolicies(selectedIntermediaryId!, {
      status: portfolioStatus === 'ALL' ? undefined : portfolioStatus,
      search: portfolioSearch || undefined,
    }),
    enabled: Boolean(selectedIntermediaryId) && can('REPORTS', 'READ'),
  });

  const commissionReportQuery = useQuery({
    queryKey: ['intermediaries', 'reports', 'commissions', selectedIntermediaryId],
    queryFn: () => fetchIntermediaryCommissionReport(selectedIntermediaryId!),
    enabled: Boolean(selectedIntermediaryId) && can('REPORTS', 'READ'),
  });

  const transfersQuery = useQuery({
    queryKey: ['intermediaries', 'transfers', transferAuditSource, transferAuditTarget],
    queryFn: () => fetchIntermediaryTransfers({
      sourceIntermediaryId: transferAuditSource,
      targetIntermediaryId: transferAuditTarget,
    }),
    enabled: can('PORTFOLIO_TRANSFERS', 'READ') || can('PORTFOLIO_TRANSFERS', 'MANAGE'),
  });

  const transferDetailQuery = useQuery({
    queryKey: ['intermediaries', 'transfers', 'detail', selectedTransferId],
    queryFn: () => fetchIntermediaryTransferById(selectedTransferId!),
    enabled: Boolean(selectedTransferId),
  });

  const transferSourceId = Form.useWatch('sourceIntermediaryId', transferForm);

  const transferPoliciesQuery = useQuery({
    queryKey: ['intermediaries', 'transfer-wizard', 'source-policies', transferSourceId],
    queryFn: () => fetchIntermediaryPortfolioPolicies(transferSourceId!),
    enabled: Boolean(transferSourceId),
  });

  useEffect(() => {
    const error = [
      listQuery.error,
      detailsQuery.error,
      licensesQuery.error,
      activeCommissionsQuery.error,
      commissionHistoryQuery.error,
      portfolioSummaryQuery.error,
      portfolioPoliciesQuery.error,
      commissionReportQuery.error,
      transfersQuery.error,
    ].find((item) => item instanceof ApiError) as ApiError | undefined;

    if (!error) return;
    if (error.status === 401) {
      message.error('Your session expired. Please sign in again.');
      navigate('/login');
    }
  }, [
    activeCommissionsQuery.error,
    commissionHistoryQuery.error,
    commissionReportQuery.error,
    detailsQuery.error,
    licensesQuery.error,
    listQuery.error,
    navigate,
    portfolioPoliciesQuery.error,
    portfolioSummaryQuery.error,
    transfersQuery.error,
  ]);

  const usersMap = useMemo(() => buildLinkedUserMap(usersQuery.data), [usersQuery.data]);

  const createMutation = useMutation({
    mutationFn: (payload: CreateIntermediaryPayload) => createIntermediary(payload),
    onSuccess: (created) => {
      const allListCaches = queryClient.getQueriesData<Intermediary[]>({ queryKey: ['intermediaries', 'list'] });
      allListCaches.forEach(([key, current]) => {
        if (!current) return;
        const filters = listFiltersFromKey(key);
        if (!matchesFilters(created, filters)) return;
        queryClient.setQueryData<Intermediary[]>(key, sortByNewest([created, ...current.filter((row) => row.id !== created.id)]));
      });

      queryClient.setQueryData(['intermediaries', 'detail', created.id], created);
      setSelectedIntermediaryId(created.id);
      setFormOpen(false);
      setFormError(null);
      setFieldErrors({});
      message.success('Intermediary created successfully');
    },
    onError: (error) => {
      setFormError(normalizeApiError(error, 'Unable to create intermediary'));
      setFieldErrors(mapFieldValidationErrors(error));
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'list'], refetchType: 'inactive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateIntermediaryPayload }) => updateIntermediary(id, payload),
    onSuccess: (updated) => {
      const allListCaches = queryClient.getQueriesData<Intermediary[]>({ queryKey: ['intermediaries', 'list'] });
      allListCaches.forEach(([key, current]) => {
        if (!current) return;
        const filters = listFiltersFromKey(key);
        const replaced = current.map((row) => (row.id === updated.id ? { ...row, ...updated } : row));
        const filtered = replaced.filter((row) => matchesFilters(row, filters));
        queryClient.setQueryData<Intermediary[]>(key, sortByNewest(filtered));
      });

      queryClient.setQueryData(['intermediaries', 'detail', updated.id], updated);
      setFormOpen(false);
      setEditingIntermediary(null);
      setFormError(null);
      setFieldErrors({});
      message.success('Intermediary updated successfully');
    },
    onError: (error) => {
      setFormError(normalizeApiError(error, 'Unable to update intermediary'));
      setFieldErrors(mapFieldValidationErrors(error));
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'detail', variables.id], refetchType: 'inactive' });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ intermediary, payload }: { intermediary: Intermediary; payload: UpdateIntermediaryStatusPayload }) => (
      updateIntermediaryStatus(intermediary.id, payload)
    ),
    onMutate: async ({ intermediary, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['intermediaries', 'list'] });
      const previousLists = queryClient.getQueriesData<Intermediary[]>({ queryKey: ['intermediaries', 'list'] });

      previousLists.forEach(([key, current]) => {
        if (!current) return;
        const filters = listFiltersFromKey(key);
        const updatedRows = current
          .map((row) => (row.id === intermediary.id ? { ...row, status: payload.status } : row))
          .filter((row) => matchesFilters(row, filters));
        queryClient.setQueryData<Intermediary[]>(key, sortByNewest(updatedRows));
      });

      const previousDetail = queryClient.getQueryData<Intermediary>(['intermediaries', 'detail', intermediary.id]);
      if (previousDetail) {
        queryClient.setQueryData<Intermediary>(['intermediaries', 'detail', intermediary.id], {
          ...previousDetail,
          status: payload.status,
        });
      }

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      (context?.previousLists ?? []).forEach(([key, data]) => {
        queryClient.setQueryData(key, data);
      });
      if (context?.previousDetail) {
        queryClient.setQueryData(['intermediaries', 'detail', variables.intermediary.id], context.previousDetail);
      }
      message.error(normalizeApiError(error, 'Unable to update status'));
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['intermediaries', 'detail', updated.id], updated);
      message.success(`Status changed to ${statusLabel(updated.status)}`);
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'detail', variables.intermediary.id], refetchType: 'inactive' });
    },
  });

  const addLicenseMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateIntermediaryLicensePayload }) => createIntermediaryLicense(id, payload),
    onSuccess: async (_created, variables) => {
      message.success('License added');
      setLicenseModalOpen(false);
      licenseForm.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'licenses', variables.id] });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'detail', variables.id], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'list'], refetchType: 'inactive' });
    },
    onError: (error) => message.error(normalizeApiError(error, 'Unable to add license')),
  });

  const addCommissionMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CreateIntermediaryCommissionPayload }) => createIntermediaryCommission(id, payload),
    onSuccess: async (_created, variables) => {
      message.success('Commission rate added');
      setCommissionModalOpen(false);
      commissionForm.resetFields();
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'commissions', 'active', variables.id] });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'commissions', 'history', variables.id] });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'detail', variables.id], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'list'], refetchType: 'inactive' });
    },
    onError: (error) => message.error(normalizeApiError(error, 'Unable to add commission rate')),
  });

  const transferMutation = useMutation({
    mutationFn: (payload: CreatePortfolioTransferPayload) => createIntermediaryTransfer(payload),
    onSuccess: async (result, payload) => {
      message.success(`Transfer executed. ${result.itemsTransferred} item(s) transferred.`);
      setTransferWizardOpen(false);
      setTransferStep(0);
      transferForm.resetFields();

      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'transfers'] });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'portfolio', 'summary', payload.sourceIntermediaryId] });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'portfolio', 'summary', payload.targetIntermediaryId] });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'portfolio', 'policies', payload.sourceIntermediaryId] });
      await queryClient.invalidateQueries({ queryKey: ['intermediaries', 'portfolio', 'policies', payload.targetIntermediaryId] });
    },
    onError: (error) => message.error(normalizeApiError(error, 'Unable to execute transfer')),
  });

  const openCreate = () => {
    setFormMode('create');
    setEditingIntermediary(null);
    setFormError(null);
    setFieldErrors({});
    profileForm.resetFields();
    profileForm.setFieldsValue({ status: 'PENDING_APPROVAL' });
    setFormOpen(true);
  };

  const openEdit = (intermediary: Intermediary) => {
    setFormMode('edit');
    setEditingIntermediary(intermediary);
    setFormError(null);
    setFieldErrors({});
    profileForm.setFieldsValue({
      code: intermediary.code,
      type: intermediary.type,
      status: intermediary.status,
      legalName: intermediary.legalName,
      displayName: intermediary.displayName ?? undefined,
      fscNumber: intermediary.fscNumber ?? undefined,
      registrationNumber: intermediary.registrationNumber ?? undefined,
      taxId: intermediary.taxId ?? undefined,
      contactEmail: intermediary.contactEmail ?? undefined,
      contactPhone: intermediary.contactPhone ?? undefined,
      region: intermediary.region ?? undefined,
      addressLine1: intermediary.addressLine1 ?? undefined,
      addressLine2: intermediary.addressLine2 ?? undefined,
      city: intermediary.city ?? undefined,
      country: intermediary.country ?? undefined,
      userId: intermediary.userId ?? undefined,
      metadataText: intermediary.metadata ? JSON.stringify(intermediary.metadata, null, 2) : undefined,
    });
    setFormOpen(true);
  };

  const openStatusModal = (target: IntermediaryStatus, intermediary: Intermediary) => {
    setSelectedIntermediaryId(intermediary.id);
    setPendingStatusTarget(target);
    statusForm.resetFields();
    setStatusModalOpen(true);
  };

  const onSubmitCreateOrEdit = async () => {
    try {
      const values = await profileForm.validateFields();
      setFormError(null);
      setFieldErrors({});

      if (formMode === 'create') {
        const payload: CreateIntermediaryPayload = {
          code: values.code.trim(),
          type: values.type,
          status: values.status,
          legalName: values.legalName.trim(),
          displayName: values.displayName?.trim(),
          fscNumber: values.fscNumber?.trim(),
          registrationNumber: values.registrationNumber?.trim(),
          taxId: values.taxId?.trim(),
          contactEmail: values.contactEmail?.trim(),
          contactPhone: values.contactPhone?.trim(),
          region: values.region?.trim(),
          addressLine1: values.addressLine1?.trim(),
          addressLine2: values.addressLine2?.trim(),
          city: values.city?.trim(),
          country: values.country?.trim(),
          userId: values.userId?.trim(),
          metadata: parseMetadata(values.metadataText),
        };
        createMutation.mutate(payload);
        return;
      }

      if (!editingIntermediary) return;
      const patch = buildPatchPayload(values, editingIntermediary);
      if (Object.keys(patch).length === 0) {
        message.info('No changes to save');
        setFormOpen(false);
        return;
      }
      updateMutation.mutate({ id: editingIntermediary.id, payload: patch });
    } catch (error) {
      if (error instanceof SyntaxError) {
        setFormError('Metadata must be valid JSON');
        return;
      }
      if (error instanceof Error && /Client references/.test(error.message)) {
        setFormError(error.message);
      }
    }
  };

  const onSubmitStatusChange = async () => {
    if (!selectedIntermediary || !pendingStatusTarget) return;

    try {
      const values = await statusForm.validateFields();
      statusMutation.mutate({
        intermediary: selectedIntermediary,
        payload: {
          status: pendingStatusTarget,
          reason: values.reason?.trim(),
        },
      });
      setStatusModalOpen(false);
    } catch {
      // Validation errors are handled by form.
    }
  };

  const onSubmitLicense = async () => {
    if (!selectedIntermediaryId) return;
    try {
      const values = await licenseForm.validateFields();
      addLicenseMutation.mutate({ id: selectedIntermediaryId, payload: values });
    } catch {
      // Validation errors are handled by form.
    }
  };

  const onSubmitCommission = async () => {
    if (!selectedIntermediaryId) return;
    try {
      const values = await commissionForm.validateFields();
      addCommissionMutation.mutate({ id: selectedIntermediaryId, payload: values });
    } catch {
      // Validation errors are handled by form.
    }
  };

  const onNextTransferStep = async () => {
    if (transferStep === 0) {
      try {
        await transferForm.validateFields(['sourceIntermediaryId', 'targetIntermediaryId', 'transferScope']);
      } catch {
        return;
      }
    }

    if (transferStep === 1) {
      try {
        await transferForm.validateFields(['policyIds']);
      } catch {
        return;
      }
    }

    setTransferStep((current) => Math.min(current + 1, 2));
  };

  const onSubmitTransfer = async () => {
    try {
      const values = await transferForm.validateFields();
      if (values.sourceIntermediaryId === values.targetIntermediaryId) {
        message.error('Source and target must be different');
        return;
      }

      const payload: CreatePortfolioTransferPayload = {
        sourceIntermediaryId: values.sourceIntermediaryId,
        targetIntermediaryId: values.targetIntermediaryId,
        transferScope: values.transferScope,
        policyIds: values.policyIds,
        notes: values.notes,
        clientReferences: parseClientReferences(values.clientReferencesText),
      };

      transferMutation.mutate(payload);
    } catch (error) {
      if (error instanceof SyntaxError) {
        message.error('Client references must be valid JSON');
      }
    }
  };

  const intermediaryActionMenu = (item: Intermediary): MenuProps => {
    const items: MenuProps['items'] = [
      {
        key: 'view',
        label: 'View details',
      },
      {
        key: 'edit',
        label: 'Edit',
        disabled: !can('INTERMEDIARIES', 'UPDATE'),
      },
      {
        type: 'divider',
      },
      {
        key: 'soft-delete',
        label: 'Soft delete',
        disabled: !can('INTERMEDIARIES', 'UPDATE') || item.status === 'INACTIVE',
        danger: true,
      },
      {
        key: 'restore',
        label: 'Restore',
        disabled: !can('INTERMEDIARIES', 'UPDATE') || item.status === 'ACTIVE',
      },
      {
        key: 'suspend',
        label: 'Suspend',
        disabled: !can('INTERMEDIARIES', 'UPDATE') || item.status === 'SUSPENDED',
      },
      {
        type: 'divider',
      },
      {
        key: 'add-license',
        label: 'Add license',
        disabled: !can('INTERMEDIARIES', 'UPDATE'),
      },
      {
        key: 'add-commission',
        label: 'Add commission',
        disabled: !can('COMMISSIONS', 'CREATE'),
      },
      {
        key: 'portfolio',
        label: 'View portfolio',
      },
      {
        key: 'transfers',
        label: 'View transfers',
      },
    ];

    return {
      items,
      onClick: ({ key }) => {
        setSelectedIntermediaryId(item.id);
        if (key === 'view') {
          setDetailTab('profile');
          setDetailsDrawerOpen(true);
        }
        if (key === 'edit') openEdit(item);
        if (key === 'soft-delete') openStatusModal('INACTIVE', item);
        if (key === 'restore') openStatusModal('ACTIVE', item);
        if (key === 'suspend') openStatusModal('SUSPENDED', item);
        if (key === 'add-license') setLicenseModalOpen(true);
        if (key === 'add-commission') setCommissionModalOpen(true);
        if (key === 'portfolio') setDetailTab('portfolioPolicies');
        if (key === 'transfers') {
          setModuleTab('transfers');
          setTransferAuditSource(item.id);
        }
      },
    };
  };

  const listColumns: ColumnsType<Intermediary> = [
    {
      title: 'Code',
      dataIndex: 'code',
      key: 'code',
      render: (_value, row) => (
        <Button
          type="link"
          className="intermediary-link-btn"
          onClick={() => {
            setSelectedIntermediaryId(row.id);
            setDetailTab('profile');
            setDetailsDrawerOpen(true);
          }}
        >
          {row.code}
        </Button>
      ),
    },
    {
      title: 'Intermediary',
      key: 'intermediaryName',
      render: (_value, row) => (
        <div>
          <div style={{ fontWeight: 600 }}>{row.displayName || row.legalName}</div>
          <Text type="secondary">{row.legalName}</Text>
        </div>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (value: IntermediaryType) => <Tag>{value}</Tag>,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (value: IntermediaryStatus) => (
        <Badge status={statusColor(value) as 'success' | 'warning' | 'processing' | 'default'} text={statusLabel(value)} />
      ),
    },
    {
      title: 'Region',
      dataIndex: 'region',
      key: 'region',
      render: (value: string | null) => value || '-',
    },
    {
      title: 'Contact',
      key: 'contact',
      responsive: ['lg'],
      render: (_value, row) => row.contactEmail || row.contactPhone || '-',
    },
    {
      title: 'Linked User',
      key: 'linkedUser',
      responsive: ['lg'],
      render: (_value, row) => linkedUserLabel(row, usersMap),
    },
    {
      title: 'Portfolio',
      key: 'portfolioCounts',
      responsive: ['xl'],
      render: (_value, row) => (
        <Space size={6}>
          <Tag>L {getCount(row, 'licensesCount')}</Tag>
          <Tag>P {getCount(row, 'policiesCount')}</Tag>
          <Tag>C {getCount(row, 'commissionRatesCount')}</Tag>
        </Space>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      responsive: ['xl'],
      render: (value: string) => shortDate(value),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_value, row) => (
        <Dropdown menu={intermediaryActionMenu(row)} trigger={['click']}>
          <Button icon={<EllipsisOutlined />} aria-label="Intermediary actions" />
        </Dropdown>
      ),
    },
  ];

  const licenseColumns: ColumnsType<IntermediaryLicense> = [
    { title: 'Document Name', dataIndex: 'documentName', key: 'documentName' },
    { title: 'Type', dataIndex: 'documentType', key: 'documentType', width: 150 },
    { title: 'Issue Date', dataIndex: 'issueDate', key: 'issueDate', width: 130, render: (value: string | null) => shortDate(value) },
    {
      title: 'Expiry Date',
      dataIndex: 'expiryDate',
      key: 'expiryDate',
      width: 200,
      render: (value: string | null) => (
        <Space size={6}>
          <span>{shortDate(value)}</span>
          {dateBadge(value)}
        </Space>
      ),
    },
    {
      title: 'Verified',
      dataIndex: 'isVerified',
      key: 'isVerified',
      width: 120,
      render: (value: boolean) => <Tag color={value ? 'success' : 'default'}>{value ? 'Verified' : 'Pending'}</Tag>,
    },
    {
      title: 'Uploaded By',
      key: 'uploadedBy',
      width: 180,
      render: (_value, row) => {
        const name = `${row.uploadedBy?.firstName ?? ''} ${row.uploadedBy?.lastName ?? ''}`.trim();
        return name || row.uploadedBy?.email || '-';
      },
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (value: string) => longDateTime(value),
    },
  ];

  const commissionColumns: ColumnsType<IntermediaryCommissionRate> = [
    { title: 'Business Class', dataIndex: 'businessClass', key: 'businessClass' },
    {
      title: 'Rate %',
      dataIndex: 'commissionPercent',
      key: 'commissionPercent',
      align: 'right',
      render: (value: number) => `${value.toFixed(2)}%`,
    },
    { title: 'Effective Date', dataIndex: 'effectiveDate', key: 'effectiveDate', render: (value: string) => shortDate(value) },
    {
      title: 'State',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 160,
      render: (active: boolean, row) => (
        <Space size={6}>
          <Tag color={active ? 'success' : 'default'}>{active ? 'Active' : 'Inactive'}</Tag>
          {!active && row.deactivatedReason ? <Text type="secondary">Superseded</Text> : null}
        </Space>
      ),
    },
    {
      title: 'Deactivated Reason',
      dataIndex: 'deactivatedReason',
      key: 'deactivatedReason',
      render: (value: string | null | undefined) => value || '-',
    },
  ];

  const portfolioPolicyColumns: ColumnsType<Awaited<ReturnType<typeof fetchIntermediaryPortfolioPolicies>>[number]> = [
    { title: 'Policy Number', dataIndex: 'policyNumber', key: 'policyNumber' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: PolicyStatus) => <Tag>{status}</Tag>,
    },
    {
      title: 'Holder',
      key: 'holder',
      render: (_value, row) => `${row.holder.firstName} ${row.holder.lastName}`.trim(),
    },
    {
      title: 'Premium',
      dataIndex: 'premiumAmount',
      key: 'premiumAmount',
      align: 'right',
      render: (value: unknown) => money(value),
    },
  ];

  const transferColumns: ColumnsType<PortfolioTransferRecord> = [
    {
      title: 'Transfer',
      key: 'id',
      render: (_value, row) => (
        <Button type="link" onClick={() => setSelectedTransferId(row.id)}>
          {row.id.slice(0, 8)}...
        </Button>
      ),
      width: 140,
    },
    {
      title: 'Source',
      key: 'sourceIntermediary',
      render: (_value, row) => row.sourceIntermediary?.displayName || row.sourceIntermediary?.legalName || row.sourceIntermediaryId,
    },
    {
      title: 'Target',
      key: 'targetIntermediary',
      render: (_value, row) => row.targetIntermediary?.displayName || row.targetIntermediary?.legalName || row.targetIntermediaryId,
    },
    {
      title: 'Requested By',
      key: 'requestedBy',
      render: (_value, row) => {
        const name = `${row.requestedBy?.firstName ?? ''} ${row.requestedBy?.lastName ?? ''}`.trim();
        return name || row.requestedBy?.email || row.createdById || '-';
      },
    },
    {
      title: 'Executed At',
      key: 'executedAt',
      render: (_value, row) => longDateTime(row.executedAt || row.createdAt),
      width: 180,
    },
    {
      title: 'Items',
      key: 'items',
      align: 'right',
      render: (_value, row) => row.itemsTransferred ?? row.policyIds.length,
      width: 90,
    },
  ];

  const commissionRows = commissionReportQuery.data?.rows ?? [];
  const commissionTotal = commissionReportQuery.data?.totalEstimatedCommission ?? 0;

  const commissionStatementColumns: ColumnsType<(typeof commissionRows)[number]> = [
    { title: 'Policy Number', dataIndex: 'policyNumber', key: 'policyNumber' },
    { title: 'Policy Type', dataIndex: 'policyType', key: 'policyType', render: (value: string | undefined) => value || '-' },
    { title: 'Business Class', dataIndex: 'businessClass', key: 'businessClass' },
    {
      title: 'Premium',
      dataIndex: 'premiumAmount',
      key: 'premiumAmount',
      align: 'right',
      render: (value: number) => money(value),
    },
    {
      title: 'Applied Rate %',
      key: 'appliedRatePercent',
      align: 'right',
      render: (_value, row) => `${toNumber(row.appliedRatePercent ?? row.commissionPercent).toFixed(2)}%`,
    },
    {
      title: 'Estimated Commission',
      key: 'estimatedCommissionAmount',
      align: 'right',
      render: (_value, row) => money(row.estimatedCommissionAmount ?? row.estimatedCommission ?? 0),
    },
    { title: 'Status', dataIndex: 'status', key: 'status', render: (value: PolicyStatus | undefined) => value ? <Tag>{value}</Tag> : '-' },
  ];

  const groupedActiveCommissions = useMemo(() => {
    const groups: Record<string, IntermediaryCommissionRate[]> = {};
    for (const item of activeCommissionsQuery.data ?? []) {
      groups[item.businessClass] = [...(groups[item.businessClass] ?? []), item];
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [activeCommissionsQuery.data]);

  const renderDirectoryFilters = (compact = false) => (
    <div className={compact ? 'intermediaries-filters compact' : 'intermediaries-filters'}>
      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Search by code, name, email"
        value={filtersDraft.search}
        onChange={(event) => setFiltersDraft((prev) => ({ ...prev, search: event.target.value }))}
      />
      <Select
        allowClear
        placeholder="Type"
        value={filtersDraft.type}
        onChange={(value) => setFiltersDraft((prev) => ({ ...prev, type: value }))}
        options={intermediaryTypeOptions.map((value) => ({ value, label: value }))}
      />
      <Select
        allowClear
        placeholder="Status"
        value={filtersDraft.status}
        onChange={(value) => setFiltersDraft((prev) => ({ ...prev, status: value }))}
        options={intermediaryStatusOptions.map((value) => ({ value, label: statusLabel(value) }))}
      />
      <Input
        allowClear
        placeholder="Region"
        value={filtersDraft.region}
        onChange={(event) => setFiltersDraft((prev) => ({ ...prev, region: event.target.value }))}
      />
      <Space>
        <Button
          type="primary"
          onClick={() => setListFilters({
            search: filtersDraft.search?.trim(),
            type: filtersDraft.type,
            status: filtersDraft.status,
            region: filtersDraft.region?.trim(),
          })}
        >
          Apply
        </Button>
        <Button
          onClick={() => {
            const cleared = { search: '', type: undefined, status: undefined, region: '' };
            setFiltersDraft(cleared);
            setListFilters(cleared);
          }}
        >
          Clear all
        </Button>
      </Space>
    </div>
  );

  const renderIntermediaryCards = () => {
    if (listQuery.isLoading) {
      return <Skeleton active paragraph={{ rows: 6 }} />;
    }

    if (!listQuery.data?.length) {
      return (
        <Empty
          description="No intermediaries found"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <ProtectedAction resource="INTERMEDIARIES" action="CREATE" mode="hide">
            <Button type="primary" onClick={openCreate}>Create intermediary</Button>
          </ProtectedAction>
        </Empty>
      );
    }

    return (
      <div className="intermediary-cards-grid">
        {listQuery.data.map((item) => (
          <Card key={item.id} className="intermediary-card" size="small">
            <div className="intermediary-card-head">
              <div>
                <Text strong>{item.code}</Text>
                <div className="intermediary-card-name">{item.displayName || item.legalName}</div>
              </div>
              <Dropdown menu={intermediaryActionMenu(item)} trigger={['click']}>
                <Button icon={<EllipsisOutlined />} />
              </Dropdown>
            </div>
            <div className="intermediary-card-meta">
              <span>{item.type}</span>
              <span>{item.region || 'No region'}</span>
            </div>
            <Badge status={statusColor(item.status) as 'success' | 'warning' | 'processing' | 'default'} text={statusLabel(item.status)} />
            <Divider />
            <div className="intermediary-card-footer">
              <Text type="secondary">Linked user</Text>
              <Text>{linkedUserLabel(item, usersMap)}</Text>
            </div>
            <div className="intermediary-card-stats">
              <span>L {getCount(item, 'licensesCount')}</span>
              <span>P {getCount(item, 'policiesCount')}</span>
              <span>C {getCount(item, 'commissionRatesCount')}</span>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  const detailError = detailsQuery.error as ApiError | undefined;

  const renderDetailBody = () => {
    if (!selectedIntermediaryId) {
      return <Empty description="Select an intermediary to view details" />;
    }

    if (detailsQuery.isLoading) {
      return <Skeleton active paragraph={{ rows: 8 }} />;
    }

    if (detailError?.status === 404) {
      return <Result status="404" title="Intermediary not found" subTitle="The selected intermediary no longer exists." />;
    }

    if (detailError?.status === 403) {
      return <InlineForbidden title="Intermediary details not allowed" subtitle="You do not have permission to view this intermediary." />;
    }

    const detail = detailsQuery.data ?? selectedIntermediary;
    if (!detail) {
      return <Empty description="No intermediary details available" />;
    }

    return (
      <Tabs
        activeKey={detailTab}
        onChange={setDetailTab}
        size="small"
        items={[
          {
            key: 'profile',
            label: 'Profile',
            children: (
              <Space direction="vertical" style={{ width: '100%' }} size={14}>
                <Descriptions column={1} size="small" bordered>
                  <Descriptions.Item label="Code">{detail.code}</Descriptions.Item>
                  <Descriptions.Item label="Type">{detail.type}</Descriptions.Item>
                  <Descriptions.Item label="Status"><Tag color={statusColor(detail.status)}>{statusLabel(detail.status)}</Tag></Descriptions.Item>
                  <Descriptions.Item label="Legal Name">{detail.legalName}</Descriptions.Item>
                  <Descriptions.Item label="Display Name">{detail.displayName || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Email">{detail.contactEmail || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Phone">{detail.contactPhone || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Region">{detail.region || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Address">
                    {[detail.addressLine1, detail.addressLine2, detail.city, detail.country].filter(Boolean).join(', ') || '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Metadata">
                    <pre className="metadata-box">{JSON.stringify(detail.metadata ?? {}, null, 2)}</pre>
                  </Descriptions.Item>
                </Descriptions>
                <Space wrap>
                  <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="hide">
                    <Button onClick={() => openEdit(detail)}>Edit profile</Button>
                  </ProtectedAction>
                  <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="hide">
                    <Button danger icon={<PauseCircleOutlined />} onClick={() => openStatusModal('INACTIVE', detail)}>Soft delete</Button>
                  </ProtectedAction>
                  <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="hide">
                    <Button icon={<CheckCircleOutlined />} onClick={() => openStatusModal('ACTIVE', detail)}>Restore</Button>
                  </ProtectedAction>
                  <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="hide">
                    <Button icon={<ExclamationCircleOutlined />} onClick={() => openStatusModal('SUSPENDED', detail)}>Suspend</Button>
                  </ProtectedAction>
                </Space>
              </Space>
            ),
          },
          {
            key: 'licenses',
            label: 'Licenses',
            children: can('INTERMEDIARIES', 'READ') ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                <div className="detail-toolbar">
                  <Text type="secondary">Read-only list with create flow only (backend supports add + list).</Text>
                  <ProtectedAction resource="INTERMEDIARIES" action="UPDATE" mode="hide">
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => setLicenseModalOpen(true)}>Add license</Button>
                  </ProtectedAction>
                </div>
                <Table
                  size="small"
                  rowKey="id"
                  dataSource={licensesQuery.data ?? []}
                  columns={licenseColumns}
                  loading={licensesQuery.isLoading}
                  pagination={{ pageSize: 5 }}
                  scroll={{ x: 900 }}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No licenses yet" /> }}
                />
              </Space>
            ) : (
              <InlineForbidden title="Licenses not allowed" />
            ),
          },
          {
            key: 'commissionRates',
            label: 'Commission Rates',
            children: can('COMMISSIONS', 'READ') ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                <div className="detail-toolbar">
                  <Text type="secondary">Active rates grouped by business class.</Text>
                  <ProtectedAction resource="COMMISSIONS" action="CREATE" mode="hide">
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => setCommissionModalOpen(true)}>Add commission rate</Button>
                  </ProtectedAction>
                </div>
                {activeCommissionsQuery.isLoading ? <Skeleton active paragraph={{ rows: 4 }} /> : null}
                {!activeCommissionsQuery.isLoading && groupedActiveCommissions.length === 0 ? <Empty description="No active commission rates" /> : null}
                {!activeCommissionsQuery.isLoading && groupedActiveCommissions.map(([group, rows]) => (
                  <Card key={group} size="small" title={group} className="intermediary-subcard">
                    <Table
                      size="small"
                      rowKey="id"
                      dataSource={rows}
                      columns={commissionColumns}
                      pagination={false}
                      scroll={{ x: 700 }}
                    />
                  </Card>
                ))}
              </Space>
            ) : (
              <InlineForbidden title="Commissions not allowed" />
            ),
          },
          {
            key: 'commissionHistory',
            label: 'Commission History',
            children: can('COMMISSIONS', 'READ') ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                <div className="detail-toolbar">
                  <Select
                    allowClear
                    placeholder="Filter business class"
                    value={commissionHistoryClass}
                    onChange={setCommissionHistoryClass}
                    style={{ minWidth: 220 }}
                    options={businessClassOptions.map((value) => ({ value, label: value }))}
                  />
                </div>
                <Table
                  size="small"
                  rowKey="id"
                  dataSource={commissionHistoryQuery.data ?? []}
                  columns={commissionColumns}
                  loading={commissionHistoryQuery.isLoading}
                  pagination={{ pageSize: 6 }}
                  scroll={{ x: 820 }}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No commission history" /> }}
                />
              </Space>
            ) : (
              <InlineForbidden title="Commissions not allowed" />
            ),
          },
          {
            key: 'portfolioSummary',
            label: 'Portfolio Summary',
            children: can('REPORTS', 'READ') ? (
              <Space direction="vertical" style={{ width: '100%' }} size={14}>
                <Row gutter={[12, 12]}>
                  <Col xs={24} sm={8}>
                    <Card size="small"><Statistic title="Total Policies" value={portfolioSummaryQuery.data?.totalPolicies ?? 0} /></Card>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Card size="small"><Statistic title="Total GWP" value={portfolioSummaryQuery.data?.totalGwp ?? 0} formatter={(value) => money(value)} /></Card>
                  </Col>
                  <Col xs={24} sm={8}>
                    <Card size="small"><Statistic title="Total Exposure" value={portfolioSummaryQuery.data?.totalExposure ?? 0} formatter={(value) => money(value)} /></Card>
                  </Col>
                </Row>
                <Card size="small" title="Policy Status Breakdown">
                  <Space wrap>
                    {(portfolioSummaryQuery.data?.statusBreakdown ?? []).map((entry) => (
                      <Tag key={entry.status}>{entry.status}: {entry.count}</Tag>
                    ))}
                    {!portfolioSummaryQuery.data?.statusBreakdown?.length ? <Text type="secondary">No status breakdown available</Text> : null}
                  </Space>
                </Card>
              </Space>
            ) : (
              <InlineForbidden title="Portfolio summary not allowed" />
            ),
          },
          {
            key: 'portfolioPolicies',
            label: 'Portfolio Policies',
            children: can('REPORTS', 'READ') ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                <div className="detail-toolbar">
                  <Space wrap>
                    <Select
                      value={portfolioStatus}
                      onChange={setPortfolioStatus}
                      style={{ minWidth: 160 }}
                      options={policyStatusFilters.map((value) => ({ value, label: value }))}
                    />
                    <Input.Search
                      allowClear
                      placeholder="Search policy number"
                      value={portfolioSearchDraft}
                      onChange={(event) => setPortfolioSearchDraft(event.target.value)}
                      onSearch={(value) => setPortfolioSearch(value.trim())}
                      style={{ width: 260 }}
                    />
                  </Space>
                </div>
                <Table
                  size="small"
                  rowKey="id"
                  dataSource={portfolioPoliciesQuery.data ?? []}
                  columns={portfolioPolicyColumns}
                  loading={portfolioPoliciesQuery.isLoading}
                  pagination={{ pageSize: 6 }}
                  scroll={{ x: 700 }}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No portfolio policies" /> }}
                />
              </Space>
            ) : (
              <InlineForbidden title="Portfolio policies not allowed" />
            ),
          },
          {
            key: 'transferAudit',
            label: 'Transfer Audit',
            children: can('PORTFOLIO_TRANSFERS', 'READ') || can('PORTFOLIO_TRANSFERS', 'MANAGE') ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                <div className="detail-toolbar">
                  <Space wrap>
                    <Select
                      allowClear
                      placeholder="Source intermediary"
                      value={transferAuditSource}
                      onChange={setTransferAuditSource}
                      options={(listQuery.data ?? []).map((item) => ({
                        label: `${item.code} - ${item.displayName || item.legalName}`,
                        value: item.id,
                      }))}
                      style={{ minWidth: 240 }}
                    />
                    <Select
                      allowClear
                      placeholder="Target intermediary"
                      value={transferAuditTarget}
                      onChange={setTransferAuditTarget}
                      options={(listQuery.data ?? []).map((item) => ({
                        label: `${item.code} - ${item.displayName || item.legalName}`,
                        value: item.id,
                      }))}
                      style={{ minWidth: 240 }}
                    />
                  </Space>
                </div>
                <Table
                  size="small"
                  rowKey="id"
                  dataSource={transfersQuery.data ?? []}
                  columns={transferColumns}
                  loading={transfersQuery.isLoading}
                  pagination={{ pageSize: 6 }}
                  scroll={{ x: 880 }}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No transfer audits" /> }}
                />
              </Space>
            ) : (
              <InlineForbidden title="Transfer audits not allowed" />
            ),
          },
          {
            key: 'commissionStatement',
            label: 'Commission Statement',
            children: can('REPORTS', 'READ') ? (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Table
                  size="small"
                  rowKey={(row) => `${row.policyId}:${row.statementDate}`}
                  dataSource={commissionRows}
                  columns={commissionStatementColumns}
                  loading={commissionReportQuery.isLoading}
                  pagination={{ pageSize: 8 }}
                  scroll={{ x: 980 }}
                  locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No commission statement rows" /> }}
                />
                <Card size="small">
                  <Statistic title="Total Estimated Commission" value={commissionTotal} formatter={(value) => money(value)} />
                </Card>
              </Space>
            ) : (
              <InlineForbidden title="Commission reports not allowed" />
            ),
          },
        ]}
      />
    );
  };

  if (!hasModuleAccess) {
    return (
      <InlineForbidden
        title="Intermediaries module unavailable"
        subtitle="You do not have permission to access intermediaries, transfers, commissions, or reports."
      />
    );
  }

  const listError = listQuery.error as ApiError | undefined;

  return (
    <div className="intermediaries-shell">
      <div className="page-header-row">
        <div>
          <Title level={3} style={{ marginBottom: 4 }}>
            <ApartmentOutlined /> Intermediaries Management
          </Title>
          <Text type="secondary">Directory, profile maintenance, status transitions, commissions, portfolio oversight, transfer audits, and statement reporting.</Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={() => {
            void queryClient.invalidateQueries({ queryKey: ['intermediaries'] });
          }}>
            Refresh
          </Button>
          <ProtectedAction resource="PORTFOLIO_TRANSFERS" action="MANAGE" mode="hide">
            <Button icon={<RetweetOutlined />} onClick={() => setTransferWizardOpen(true)}>Transfer wizard</Button>
          </ProtectedAction>
          <ProtectedAction resource="INTERMEDIARIES" action="CREATE" mode="hide">
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Create intermediary</Button>
          </ProtectedAction>
        </Space>
      </div>

      {listError?.status === 403 ? (
        <InlineForbidden title="Directory access denied" subtitle="You do not have permission to read intermediaries." />
      ) : null}

      {listError && listError.status !== 403 ? (
        <Alert type="error" showIcon message={listError.message} style={{ marginBottom: 12 }} />
      ) : null}

      <Tabs
        activeKey={moduleTab}
        onChange={(value) => setModuleTab(value as 'directory' | 'transfers')}
        items={[
          {
            key: 'directory',
            label: 'Intermediary Directory',
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Card className="section-card">
                  <div className="intermediaries-chip-row">
                    {quickStatusChips.map((status) => (
                      <Button
                        key={status}
                        size="small"
                        type={(status === 'ALL' ? !listFilters.status : listFilters.status === status) ? 'primary' : 'default'}
                        onClick={() => {
                          const nextFilters = { ...filtersDraft, status: status === 'ALL' ? undefined : status };
                          setFiltersDraft(nextFilters);
                          setListFilters(nextFilters);
                        }}
                      >
                        {status === 'ALL' ? 'All' : statusLabel(status)}
                      </Button>
                    ))}
                  </div>

                  {mobile ? (
                    <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                      <Button icon={<SyncOutlined />} onClick={() => setFiltersDrawerOpen(true)}>Filters</Button>
                      <Text type="secondary">{listQuery.data?.length ?? 0} result(s)</Text>
                    </Space>
                  ) : (
                    renderDirectoryFilters()
                  )}
                </Card>

                {mobile ? (
                  <Card className="section-card">{renderIntermediaryCards()}</Card>
                ) : (
                  <Card className="section-card" styles={{ body: { padding: 0 } }}>
                    <div className="intermediaries-table-hint">
                      Click any row or code to open a full details workspace.
                    </div>
                    <Table
                      rowKey="id"
                      dataSource={listQuery.data ?? []}
                      columns={listColumns}
                      loading={listQuery.isLoading}
                      pagination={{ pageSize: 10, showSizeChanger: true }}
                      locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No intermediaries found" /> }}
                      rowClassName={(record) => (record.id === selectedIntermediaryId ? 'intermediary-row-selected' : '')}
                      onRow={(record) => ({
                        onClick: () => {
                          setSelectedIntermediaryId(record.id);
                          setDetailTab('profile');
                          setDetailsDrawerOpen(true);
                        },
                      })}
                    />
                  </Card>
                )}
              </Space>
            ),
          },
          {
            key: 'transfers',
            label: 'Portfolio Transfers',
            children: (
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Card className="section-card" title="Transfer Wizard" extra={(
                  <ProtectedAction resource="PORTFOLIO_TRANSFERS" action="MANAGE" mode="hide">
                    <Button type="primary" icon={<RetweetOutlined />} onClick={() => setTransferWizardOpen(true)}>
                      Open wizard
                    </Button>
                  </ProtectedAction>
                )}>
                  <Alert
                    type="info"
                    showIcon
                    message="Use status-based transfer audit and portfolio updates after each transfer. Source and target must be different."
                  />
                </Card>

                <Card className="section-card" title="Transfer Audit Logs" styles={{ body: { padding: 0 } }}>
                  <div className="detail-toolbar transfers-toolbar">
                    <Select
                      allowClear
                      placeholder="Source intermediary"
                      value={transferAuditSource}
                      onChange={setTransferAuditSource}
                      options={(listQuery.data ?? []).map((item) => ({
                        label: `${item.code} - ${item.displayName || item.legalName}`,
                        value: item.id,
                      }))}
                      style={{ minWidth: 240 }}
                    />
                    <Select
                      allowClear
                      placeholder="Target intermediary"
                      value={transferAuditTarget}
                      onChange={setTransferAuditTarget}
                      options={(listQuery.data ?? []).map((item) => ({
                        label: `${item.code} - ${item.displayName || item.legalName}`,
                        value: item.id,
                      }))}
                      style={{ minWidth: 240 }}
                    />
                  </div>
                  <Table
                    rowKey="id"
                    dataSource={transfersQuery.data ?? []}
                    columns={transferColumns}
                    loading={transfersQuery.isLoading}
                    pagination={{ pageSize: 10 }}
                    scroll={{ x: 900 }}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No transfer audits" /> }}
                  />
                </Card>
              </Space>
            ),
          },
        ]}
      />

      <Drawer
        title="Filters"
        open={filtersDrawerOpen}
        onClose={() => setFiltersDrawerOpen(false)}
        placement="bottom"
        height="75vh"
      >
        {renderDirectoryFilters(true)}
      </Drawer>

      <Drawer
        title={selectedIntermediary ? `${selectedIntermediary.code} details` : 'Intermediary details'}
        open={detailsDrawerOpen}
        onClose={() => setDetailsDrawerOpen(false)}
        placement="right"
        width={mobile ? '100%' : 760}
      >
        {renderDetailBody()}
      </Drawer>

      <Drawer
        title={formMode === 'create' ? 'Create intermediary' : 'Edit intermediary'}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        width={mobile ? '100%' : 860}
        destroyOnClose
        extra={(
          <Button
            type="primary"
            onClick={() => { void onSubmitCreateOrEdit(); }}
            loading={createMutation.isPending || updateMutation.isPending}
          >
            {formMode === 'create' ? 'Create' : 'Save changes'}
          </Button>
        )}
      >
        {formError ? <Alert type="error" showIcon message={formError} style={{ marginBottom: 12 }} /> : null}
        <Form layout="vertical" form={profileForm}>
          <Divider>Basic details</Divider>
          <Row gutter={12}>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="code" label="Code" rules={[{ required: formMode === 'create', message: 'Code is required' }, { max: 30, message: 'Max 30 characters' }]} help={fieldErrors.code?.[0]} validateStatus={fieldErrors.code ? 'error' : ''}>
                <Input placeholder="BRK-0001" maxLength={30} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="type" label="Type" rules={[{ required: formMode === 'create', message: 'Type is required' }]} help={fieldErrors.type?.[0]} validateStatus={fieldErrors.type ? 'error' : ''}>
                <Select options={intermediaryTypeOptions.map((value) => ({ value, label: value }))} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item name="status" label="Status" help={fieldErrors.status?.[0]} validateStatus={fieldErrors.status ? 'error' : ''}>
                <Select options={intermediaryStatusOptions.map((value) => ({ value, label: statusLabel(value) }))} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item name="legalName" label="Legal Name" rules={[{ required: formMode === 'create', message: 'Legal name is required' }, { max: 200, message: 'Max 200 characters' }]} help={fieldErrors.legalName?.[0]} validateStatus={fieldErrors.legalName ? 'error' : ''}>
                <Input maxLength={200} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item name="displayName" label="Display Name" rules={[{ max: 200, message: 'Max 200 characters' }]} help={fieldErrors.displayName?.[0]} validateStatus={fieldErrors.displayName ? 'error' : ''}>
                <Input maxLength={200} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={8}><Form.Item name="fscNumber" label="FSC Number" rules={[{ max: 100 }]}><Input maxLength={100} /></Form.Item></Col>
            <Col xs={24} sm={8}><Form.Item name="registrationNumber" label="Registration Number" rules={[{ max: 100 }]}><Input maxLength={100} /></Form.Item></Col>
            <Col xs={24} sm={8}><Form.Item name="taxId" label="Tax ID" rules={[{ max: 100 }]}><Input maxLength={100} /></Form.Item></Col>
          </Row>

          <Divider>Contact info</Divider>
          <Row gutter={12}>
            <Col xs={24} sm={8}>
              <Form.Item name="contactEmail" label="Contact Email" rules={[{ type: 'email', message: 'Enter a valid email' }]} help={fieldErrors.contactEmail?.[0]} validateStatus={fieldErrors.contactEmail ? 'error' : ''}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="contactPhone" label="Contact Phone" rules={[{ max: 50 }]} help={fieldErrors.contactPhone?.[0]} validateStatus={fieldErrors.contactPhone ? 'error' : ''}>
                <Input maxLength={50} />
              </Form.Item>
            </Col>
            <Col xs={24} sm={8}>
              <Form.Item name="region" label="Region" rules={[{ max: 100 }]} help={fieldErrors.region?.[0]} validateStatus={fieldErrors.region ? 'error' : ''}>
                <Input maxLength={100} />
              </Form.Item>
            </Col>
          </Row>

          <Divider>Address</Divider>
          <Row gutter={12}>
            <Col xs={24} sm={12}><Form.Item name="addressLine1" label="Address Line 1" rules={[{ max: 255 }]}><Input maxLength={255} /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="addressLine2" label="Address Line 2" rules={[{ max: 255 }]}><Input maxLength={255} /></Form.Item></Col>
          </Row>
          <Row gutter={12}>
            <Col xs={24} sm={12}><Form.Item name="city" label="City" rules={[{ max: 100 }]}><Input maxLength={100} /></Form.Item></Col>
            <Col xs={24} sm={12}><Form.Item name="country" label="Country" rules={[{ max: 100 }]}><Input maxLength={100} /></Form.Item></Col>
          </Row>

          <Divider>Link user</Divider>
          <Form.Item
            name="userId"
            label="Linked User"
            rules={[{ pattern: uuidRegex, message: 'Must be a UUID' }]}
            help={fieldErrors.userId?.[0]}
            validateStatus={fieldErrors.userId ? 'error' : ''}
          >
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Select user"
              loading={usersQuery.isLoading}
              options={(usersQuery.data ?? []).map((user) => ({
                value: user.id,
                label: `${user.firstName} ${user.lastName} (${user.email})${user.role === 'AGENT' ? ' - AGENT' : ''}`,
              }))}
            />
          </Form.Item>

          <Divider>Metadata</Divider>
          <Form.Item name="metadataText" label="Metadata (JSON object)">
            <Input.TextArea rows={5} placeholder='{"onboardingChannel":"manual","notes":"Priority partner"}' />
          </Form.Item>
        </Form>
      </Drawer>

      <Modal
        title="Confirm status change"
        open={statusModalOpen}
        onCancel={() => setStatusModalOpen(false)}
        onOk={() => { void onSubmitStatusChange(); }}
        okButtonProps={{ loading: statusMutation.isPending }}
      >
        <Alert
          type="warning"
          showIcon
          message={pendingStatusTarget === 'INACTIVE' ? 'Soft delete will set status to INACTIVE.' : `Status will be updated to ${pendingStatusTarget}.`}
          style={{ marginBottom: 12 }}
        />
        <Form form={statusForm} layout="vertical">
          <Form.Item name="reason" label="Reason (optional)" rules={[{ max: 250, message: 'Max 250 characters' }]}>
            <Input.TextArea rows={3} maxLength={250} placeholder="Add context for this transition" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Add license"
        open={licenseModalOpen}
        onCancel={() => setLicenseModalOpen(false)}
        onOk={() => { void onSubmitLicense(); }}
        okButtonProps={{ loading: addLicenseMutation.isPending }}
      >
        <Alert type="info" showIcon message="Backend supports create + list only for licenses." style={{ marginBottom: 12 }} />
        <Form form={licenseForm} layout="vertical">
          <Form.Item name="documentName" label="Document Name" rules={[{ required: true }, { max: 200 }]}><Input maxLength={200} /></Form.Item>
          <Form.Item name="documentType" label="Document Type" rules={[{ required: true }, { max: 100 }]}><Input maxLength={100} /></Form.Item>
          <Form.Item name="fileUrl" label="File URL" rules={[{ required: true }, { max: 500 }, { type: 'url', message: 'Enter a valid URL' }]}><Input maxLength={500} /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="issueDate" label="Issue Date"><Input type="date" /></Form.Item></Col>
            <Col span={12}><Form.Item name="expiryDate" label="Expiry Date"><Input type="date" /></Form.Item></Col>
          </Row>
          <Form.Item name="isVerified" label="Verified" initialValue={false}>
            <Select options={[{ value: true, label: 'Yes' }, { value: false, label: 'No' }]} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Add commission rate"
        open={commissionModalOpen}
        onCancel={() => setCommissionModalOpen(false)}
        onOk={() => { void onSubmitCommission(); }}
        okButtonProps={{ loading: addCommissionMutation.isPending }}
      >
        <Alert type="info" showIcon message="Creating a new active rate for the same business class supersedes previous active rates." style={{ marginBottom: 12 }} />
        <Form form={commissionForm} layout="vertical">
          <Form.Item name="businessClass" label="Business Class" rules={[{ required: true }]}>
            <Select options={businessClassOptions.map((value) => ({ value, label: value }))} />
          </Form.Item>
          <Form.Item
            name="commissionPercent"
            label="Commission Percent"
            rules={[
              { required: true },
              {
                validator: (_rule, value: number | undefined) => {
                  if (typeof value !== 'number' || Number.isNaN(value)) return Promise.reject(new Error('Enter commission percent'));
                  if (value < 0 || value > 100) return Promise.reject(new Error('Must be between 0 and 100'));
                  const decimalPlaces = String(value).split('.')[1]?.length ?? 0;
                  if (decimalPlaces > 4) return Promise.reject(new Error('Maximum 4 decimal places'));
                  return Promise.resolve();
                },
              },
            ]}
          >
            <InputNumber min={0} max={100} step={0.0001} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="effectiveDate" label="Effective Date" rules={[{ required: true }]}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="deactivatedReason" label="Deactivated Reason" rules={[{ max: 255 }]}>
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="Transfer Wizard"
        open={transferWizardOpen}
        onClose={() => {
          setTransferWizardOpen(false);
          setTransferStep(0);
        }}
        width={mobile ? '100%' : 840}
      >
        <Steps
          size="small"
          current={transferStep}
          items={[
            { title: 'Scope' },
            { title: 'Policies' },
            { title: 'Confirm' },
          ]}
          style={{ marginBottom: 18 }}
        />

        <Form form={transferForm} layout="vertical">
          {transferStep === 0 ? (
            <Row gutter={12}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="sourceIntermediaryId"
                  label="Source Intermediary"
                  rules={[{ required: true, message: 'Select source' }, { pattern: uuidRegex, message: 'Must be UUID' }]}
                >
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={(listQuery.data ?? []).map((item) => ({
                      value: item.id,
                      label: `${item.code} - ${item.displayName || item.legalName}`,
                    }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="targetIntermediaryId"
                  label="Target Intermediary"
                  dependencies={['sourceIntermediaryId']}
                  rules={[
                    { required: true, message: 'Select target' },
                    { pattern: uuidRegex, message: 'Must be UUID' },
                    ({ getFieldValue }) => ({
                      validator: (_rule, value: string) => {
                        const source = getFieldValue('sourceIntermediaryId');
                        if (!value || !source || value !== source) return Promise.resolve();
                        return Promise.reject(new Error('Source and target must be different'));
                      },
                    }),
                  ]}
                >
                  <Select
                    showSearch
                    optionFilterProp="label"
                    options={(listQuery.data ?? []).map((item) => ({
                      value: item.id,
                      label: `${item.code} - ${item.displayName || item.legalName}`,
                    }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="transferScope" label="Transfer Scope" rules={[{ required: true, message: 'Select scope' }]}>
                  <Select options={transferScopeOptions.map((value) => ({ value, label: value }))} />
                </Form.Item>
              </Col>
            </Row>
          ) : null}

          {transferStep === 1 ? (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Alert type="info" showIcon message="Choose one or more policies from source intermediary portfolio." />
              <Form.Item
                name="policyIds"
                label="Policies"
                rules={[
                  { required: true, message: 'Select at least one policy' },
                  {
                    validator: (_rule, value: string[]) => {
                      if (!Array.isArray(value) || value.length === 0) return Promise.reject(new Error('Select at least one policy'));
                      if (!value.every((id) => uuidRegex.test(id))) return Promise.reject(new Error('All policy IDs must be UUIDs'));
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <Select
                  mode="multiple"
                  loading={transferPoliciesQuery.isLoading}
                  options={(transferPoliciesQuery.data ?? []).map((policy) => ({
                    value: policy.id,
                    label: `${policy.policyNumber} - ${policy.status} - ${money(policy.premiumAmount)}`,
                  }))}
                />
              </Form.Item>
            </Space>
          ) : null}

          {transferStep === 2 ? (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Form.Item name="clientReferencesText" label="Client references JSON map (optional)">
                <Input.TextArea rows={4} placeholder='{"policy-uuid":"CLIENT-REF-001"}' />
              </Form.Item>
              <Form.Item name="notes" label="Notes" rules={[{ max: 1000, message: 'Max 1000 characters' }]}>
                <Input.TextArea rows={4} maxLength={1000} />
              </Form.Item>
              <Alert type="warning" showIcon message="Confirm transfer carefully. This operation changes portfolio ownership and writes to transfer audit." />
            </Space>
          ) : null}
        </Form>

        <div className="transfer-footer-actions">
          <Button onClick={() => setTransferStep((step) => Math.max(step - 1, 0))} disabled={transferStep === 0}>Back</Button>
          {transferStep < 2 ? (
            <Button type="primary" onClick={() => { void onNextTransferStep(); }}>Next</Button>
          ) : (
            <Button type="primary" loading={transferMutation.isPending} onClick={() => { void onSubmitTransfer(); }}>
              Confirm transfer
            </Button>
          )}
        </div>
      </Drawer>

      <Modal
        title="Transfer audit detail"
        open={Boolean(selectedTransferId)}
        onCancel={() => setSelectedTransferId(null)}
        footer={null}
      >
        {transferDetailQuery.isLoading ? <Skeleton active paragraph={{ rows: 5 }} /> : null}
        {(transferDetailQuery.error as ApiError | undefined)?.status === 404 ? (
          <Result status="404" title="Transfer not found" subTitle="The transfer audit record could not be found." />
        ) : null}
        {transferDetailQuery.data ? (
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Transfer ID">{transferDetailQuery.data.id}</Descriptions.Item>
            <Descriptions.Item label="Source">{transferDetailQuery.data.sourceIntermediary?.displayName || transferDetailQuery.data.sourceIntermediaryId}</Descriptions.Item>
            <Descriptions.Item label="Target">{transferDetailQuery.data.targetIntermediary?.displayName || transferDetailQuery.data.targetIntermediaryId}</Descriptions.Item>
            <Descriptions.Item label="Scope">{transferDetailQuery.data.transferScope}</Descriptions.Item>
            <Descriptions.Item label="Requested By">
              {`${transferDetailQuery.data.requestedBy?.firstName ?? ''} ${transferDetailQuery.data.requestedBy?.lastName ?? ''}`.trim()
                || transferDetailQuery.data.requestedBy?.email
                || transferDetailQuery.data.createdById
                || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="Executed At">{longDateTime(transferDetailQuery.data.executedAt || transferDetailQuery.data.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="Policies">
              {(transferDetailQuery.data.transferredPolicies ?? []).map((policy) => policy.policyNumber || policy.id).join(', ')
                || transferDetailQuery.data.policyIds.join(', ')}
            </Descriptions.Item>
            <Descriptions.Item label="Notes">{transferDetailQuery.data.notes || '-'}</Descriptions.Item>
          </Descriptions>
        ) : null}
      </Modal>
    </div>
  );
};

export default IntermediariesModule;
