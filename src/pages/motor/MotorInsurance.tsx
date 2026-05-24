import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  Col,
  Descriptions,
  Dropdown,
  Drawer,
  Empty,
  Form,
  Grid,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Result,
  Row,
  Select,
  Space,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FilterOutlined,
  MoreOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { ApiError } from '../../api';
import {
  createMotorPolicy,
  fetchMotorHolders,
  fetchMotorPolicies,
  fetchMotorPolicyById,
  softDeleteMotorPolicy,
  updateMotorPolicy,
} from '../../api/motor';
import type {
  CreatePolicyPayload,
  Policy,
  PolicyStatus,
  UpdatePolicyPayload,
  User,
} from '../../api/types';
import ProtectedAction from '../../auth/ProtectedAction';
import { InlineForbidden } from '../../auth/ProtectedRoute';
import { useAuth } from '../../auth/AuthContext';
import PolicyStatusBadge from '../../components/policies/PolicyStatusBadge';
import '../policies/policies.css';

type StatusFilter = 'ALL' | PolicyStatus;

interface MotorFilters {
  policyNumber: string;
  holderQuery: string;
  premiumMin?: number;
  premiumMax?: number;
  coverageMin?: number;
  coverageMax?: number;
  startDateFrom: string;
  startDateTo: string;
  endDateFrom: string;
  endDateTo: string;
}

interface MotorFormValues {
  policyNumber: string;
  premiumAmount: number;
  coverageAmount: number;
  startDate: string;
  endDate: string;
  holderId: string;
  status?: PolicyStatus;
  notes?: string;
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toMoney(value: number | string): string {
  const parsed = Number(value);
  return new Intl.NumberFormat('en-MU', {
    style: 'currency',
    currency: 'MUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isNaN(parsed) ? 0 : parsed);
}

function toDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

function holderName(policy: Policy): string {
  return `${policy.holder?.firstName ?? ''} ${policy.holder?.lastName ?? ''}`.trim() || 'Unknown holder';
}

function normalizeErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

function extractFieldErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError)) return {};

  const payload = error.payload as { message?: unknown } | undefined;
  const raw = payload?.message;
  const lines = typeof raw === 'string'
    ? [raw]
    : Array.isArray(raw)
      ? raw.filter((entry): entry is string => typeof entry === 'string')
      : [];

  const mapped: Record<string, string[]> = {};
  for (const line of lines) {
    const text = line.toLowerCase();
    if (text.includes('policynumber') || text.includes('policy number')) {
      mapped.policyNumber = [...(mapped.policyNumber ?? []), line];
    } else if (text.includes('premium')) {
      mapped.premiumAmount = [...(mapped.premiumAmount ?? []), line];
    } else if (text.includes('coverage')) {
      mapped.coverageAmount = [...(mapped.coverageAmount ?? []), line];
    } else if (text.includes('start')) {
      mapped.startDate = [...(mapped.startDate ?? []), line];
    } else if (text.includes('end')) {
      mapped.endDate = [...(mapped.endDate ?? []), line];
    } else if (text.includes('holder')) {
      mapped.holderId = [...(mapped.holderId ?? []), line];
    } else if (text.includes('note')) {
      mapped.notes = [...(mapped.notes ?? []), line];
    }
  }

  if (error.status === 409) {
    mapped.policyNumber = [...(mapped.policyNumber ?? []), error.message];
  }

  return mapped;
}

function decimalValidator(label: string) {
  return async (_: unknown, value: unknown) => {
    if (value === undefined || value === null || value === '') {
      throw new Error(`${label} is required`);
    }
    const asString = String(value);
    const parsed = Number(value);
    if (!(parsed > 0)) throw new Error(`${label} must be greater than 0`);
    if (!/^\d+(\.\d{1,2})?$/.test(asString)) throw new Error(`${label} must have at most 2 decimals`);
  };
}

const defaultFilters: MotorFilters = {
  policyNumber: '',
  holderQuery: '',
  premiumMin: undefined,
  premiumMax: undefined,
  coverageMin: undefined,
  coverageMax: undefined,
  startDateFrom: '',
  startDateTo: '',
  endDateFrom: '',
  endDateTo: '',
};

const statusOptions: Array<{ label: string; value: StatusFilter }> = [
  { label: 'All statuses', value: 'ALL' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Expired', value: 'EXPIRED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

function normalizeMotorFormValues(policy: Policy): MotorFormValues {
  return {
    policyNumber: policy.policyNumber,
    premiumAmount: Number(policy.premiumAmount),
    coverageAmount: Number(policy.coverageAmount),
    startDate: policy.startDate.slice(0, 10),
    endDate: policy.endDate.slice(0, 10),
    holderId: policy.holderId,
    status: policy.status,
    notes: policy.notes ?? '',
  };
}

const MotorInsurance: React.FC = () => {
  const screens = Grid.useBreakpoint();
  const mobile = !screens.md;
  const queryClient = useQueryClient();
  const { can } = useAuth();

  const [quickSearch, setQuickSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [filters, setFilters] = useState<MotorFilters>(defaultFilters);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = mobile ? 6 : 10;

  const [form] = Form.useForm<MotorFormValues>();
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formBusy, setFormBusy] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Policy | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteAck, setDeleteAck] = useState(false);

  const statusQuery = statusFilter === 'ALL' ? undefined : statusFilter;

  const motorPoliciesQuery = useQuery({
    queryKey: ['motor-policies', 'list', statusFilter],
    queryFn: () => fetchMotorPolicies(statusQuery),
  });

  const usersQuery = useQuery({
    queryKey: ['motor-policies', 'holders'],
    queryFn: fetchMotorHolders,
  });

  const detailQuery = useQuery({
    queryKey: ['motor-policies', 'detail', selectedPolicyId],
    queryFn: () => fetchMotorPolicyById(selectedPolicyId!),
    enabled: detailOpen && Boolean(selectedPolicyId),
  });

  useEffect(() => {
    if (motorPoliciesQuery.error instanceof ApiError && motorPoliciesQuery.error.status === 401) {
      message.error('Session expired. Please sign in again.');
      window.location.assign('/login');
    }
  }, [motorPoliciesQuery.error]);

  const listData = useMemo(() => (motorPoliciesQuery.data ?? []).filter((policy) => policy.type === 'AUTO'), [motorPoliciesQuery.data]);

  const policyMatchesFilters = (policy: Policy, activeFilters: MotorFilters, activeSearch: string) => {
    if (policy.type !== 'AUTO') return false;

    const searchTerm = activeSearch.trim().toLowerCase();
    const holder = holderName(policy).toLowerCase();
    const holderEmail = (policy.holder?.email ?? '').toLowerCase();

    if (searchTerm) {
      const matchesQuick = policy.policyNumber.toLowerCase().includes(searchTerm)
        || holder.includes(searchTerm)
        || holderEmail.includes(searchTerm);
      if (!matchesQuick) return false;
    }

    if (activeFilters.policyNumber.trim() && !policy.policyNumber.toLowerCase().includes(activeFilters.policyNumber.trim().toLowerCase())) {
      return false;
    }

    if (activeFilters.holderQuery.trim()) {
      const holderTerm = activeFilters.holderQuery.trim().toLowerCase();
      const matchesHolder = holder.includes(holderTerm) || holderEmail.includes(holderTerm);
      if (!matchesHolder) return false;
    }

    const premium = Number(policy.premiumAmount);
    const coverage = Number(policy.coverageAmount);
    const startTs = new Date(policy.startDate).getTime();
    const endTs = new Date(policy.endDate).getTime();

    if (typeof activeFilters.premiumMin === 'number' && premium < activeFilters.premiumMin) return false;
    if (typeof activeFilters.premiumMax === 'number' && premium > activeFilters.premiumMax) return false;
    if (typeof activeFilters.coverageMin === 'number' && coverage < activeFilters.coverageMin) return false;
    if (typeof activeFilters.coverageMax === 'number' && coverage > activeFilters.coverageMax) return false;

    if (activeFilters.startDateFrom && startTs < new Date(activeFilters.startDateFrom).getTime()) return false;
    if (activeFilters.startDateTo && startTs > new Date(activeFilters.startDateTo).getTime()) return false;
    if (activeFilters.endDateFrom && endTs < new Date(activeFilters.endDateFrom).getTime()) return false;
    if (activeFilters.endDateTo && endTs > new Date(activeFilters.endDateTo).getTime()) return false;

    return true;
  };

  const filteredPolicies = useMemo(() => listData
    .filter((policy) => policyMatchesFilters(policy, filters, quickSearch))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [listData, filters, quickSearch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [quickSearch, statusFilter, filters]);

  const pagedPolicies = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPolicies.slice(start, start + pageSize);
  }, [filteredPolicies, currentPage, pageSize]);

  const selectedPolicy = useMemo(() => {
    if (!selectedPolicyId) return null;
    return detailQuery.data ?? listData.find((policy) => policy.id === selectedPolicyId) ?? null;
  }, [detailQuery.data, listData, selectedPolicyId]);

  const createMutation = useMutation({
    mutationFn: (payload: Omit<CreatePolicyPayload, 'type'>) => createMotorPolicy(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['motor-policies', 'list'] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['motor-policies', 'list'] });
      const now = new Date().toISOString();
      const optimisticId = `temp-${Date.now()}`;
      const holder = usersQuery.data?.find((user) => user.id === payload.holderId);

      const optimisticPolicy: Policy = {
        id: optimisticId,
        policyNumber: payload.policyNumber,
        type: 'AUTO',
        status: 'PENDING',
        premiumAmount: payload.premiumAmount,
        coverageAmount: payload.coverageAmount,
        startDate: payload.startDate,
        endDate: payload.endDate,
        holderId: payload.holderId,
        notes: payload.notes ?? null,
        createdAt: now,
        updatedAt: now,
        holder: {
          id: payload.holderId,
          firstName: holder?.firstName ?? 'Unknown',
          lastName: holder?.lastName ?? 'Holder',
          email: holder?.email ?? 'unknown@example.com',
        },
      };

      previousLists.forEach(([cacheKey, current]) => {
        if (!current) return;
        const keyStatus = cacheKey[2] as StatusFilter | undefined;
        const matchesStatus = !keyStatus || keyStatus === 'ALL' || keyStatus === optimisticPolicy.status;
        if (!matchesStatus) return;
        if (!policyMatchesFilters(optimisticPolicy, filters, quickSearch)) return;
        queryClient.setQueryData<Policy[]>(cacheKey, [optimisticPolicy, ...current]);
      });

      return { previousLists, optimisticId };
    },
    onError: (error, _payload, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, oldData]) => {
        queryClient.setQueryData(cacheKey, oldData);
      });

      setFormError(normalizeErrorMessage(error, 'Unable to create motor policy'));
      setFieldErrors(extractFieldErrors(error));
    },
    onSuccess: (created, _payload, context) => {
      const listCaches = queryClient.getQueriesData<Policy[]>({ queryKey: ['motor-policies', 'list'] });
      listCaches.forEach(([cacheKey, current]) => {
        if (!current) return;
        const replaced = current.map((row) => (row.id === context?.optimisticId ? created : row));
        const exists = replaced.some((row) => row.id === created.id);
        const keyStatus = cacheKey[2] as StatusFilter | undefined;
        const matchesStatus = !keyStatus || keyStatus === 'ALL' || keyStatus === created.status;

        if (!exists && matchesStatus && policyMatchesFilters(created, filters, quickSearch)) {
          queryClient.setQueryData(cacheKey, [created, ...replaced]);
          return;
        }

        queryClient.setQueryData(cacheKey, replaced);
      });

      queryClient.setQueryData(['motor-policies', 'detail', created.id], created);
      setFormOpen(false);
      setEditingPolicy(null);
      setFormError(null);
      setFieldErrors({});
      message.success('Motor policy created');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['motor-policies', 'list'], refetchType: 'inactive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ policyId, payload }: { policyId: string; payload: UpdatePolicyPayload }) => updateMotorPolicy(policyId, payload),
    onMutate: async ({ policyId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['motor-policies', 'list'] });
      await queryClient.cancelQueries({ queryKey: ['motor-policies', 'detail', policyId] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['motor-policies', 'list'] });
      const previousDetail = queryClient.getQueryData<Policy>(['motor-policies', 'detail', policyId]);

      previousLists.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData<Policy[]>(
          cacheKey,
          current.map((row) => (row.id === policyId ? { ...row, ...payload, type: 'AUTO' } : row)),
        );
      });

      if (previousDetail) {
        queryClient.setQueryData<Policy>(['motor-policies', 'detail', policyId], { ...previousDetail, ...payload, type: 'AUTO' });
      }

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, oldData]) => {
        queryClient.setQueryData(cacheKey, oldData);
      });

      if (context?.previousDetail) {
        queryClient.setQueryData(['motor-policies', 'detail', variables.policyId], context.previousDetail);
      }

      setFormError(normalizeErrorMessage(error, 'Unable to update motor policy'));
      setFieldErrors(extractFieldErrors(error));
    },
    onSuccess: (updated) => {
      const listCaches = queryClient.getQueriesData<Policy[]>({ queryKey: ['motor-policies', 'list'] });
      listCaches.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData(cacheKey, current.map((row) => (row.id === updated.id ? updated : row)));
      });

      queryClient.setQueryData(['motor-policies', 'detail', updated.id], updated);
      setFormOpen(false);
      setEditingPolicy(null);
      setFormError(null);
      setFieldErrors({});
      message.success('Motor policy updated');
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['motor-policies', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['motor-policies', 'detail', variables.policyId], refetchType: 'inactive' });
    },
  });

  const softDeleteMutation = useMutation({
    mutationFn: ({ policyId, notes }: { policyId: string; notes?: string }) => softDeleteMotorPolicy(policyId, notes),
    onMutate: async ({ policyId }) => {
      await queryClient.cancelQueries({ queryKey: ['motor-policies', 'list'] });
      await queryClient.cancelQueries({ queryKey: ['motor-policies', 'detail', policyId] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['motor-policies', 'list'] });
      const previousDetail = queryClient.getQueryData<Policy>(['motor-policies', 'detail', policyId]);

      previousLists.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData(cacheKey, current.filter((row) => row.id !== policyId));
      });

      if (previousDetail) {
        queryClient.setQueryData(['motor-policies', 'detail', policyId], { ...previousDetail, status: 'CANCELLED' });
      }

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, oldData]) => {
        queryClient.setQueryData(cacheKey, oldData);
      });

      if (context?.previousDetail) {
        queryClient.setQueryData(['motor-policies', 'detail', variables.policyId], context.previousDetail);
      }

      message.error(normalizeErrorMessage(error, 'Unable to cancel motor policy'));
    },
    onSuccess: () => {
      setDeleteOpen(false);
      setDeleteTarget(null);
      setDeleteAck(false);
      setDeleteConfirmText('');
      message.success('Motor policy cancelled (soft delete)');
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['motor-policies', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['motor-policies', 'detail', variables.policyId], refetchType: 'inactive' });
    },
  });

  const queryError = motorPoliciesQuery.error instanceof ApiError ? motorPoliciesQuery.error : null;

  const openCreate = () => {
    setFormMode('create');
    setEditingPolicy(null);
    setFormError(null);
    setFieldErrors({});
    form.resetFields();
    form.setFieldsValue({
      policyNumber: '',
      premiumAmount: 0,
      coverageAmount: 0,
      startDate: '',
      endDate: '',
      holderId: '',
      notes: '',
      status: 'PENDING',
    });
    setFormOpen(true);
  };

  const openEdit = async (policy: Policy) => {
    setFormBusy(true);
    setFormError(null);
    setFieldErrors({});
    setFormMode('edit');

    try {
      const detail = await queryClient.fetchQuery({
        queryKey: ['motor-policies', 'detail', policy.id],
        queryFn: () => fetchMotorPolicyById(policy.id),
        staleTime: 30_000,
      });

      if (detail.type !== 'AUTO') {
        message.error('Selected policy is not a motor policy');
        return;
      }

      setEditingPolicy(detail);
      form.resetFields();
      form.setFieldsValue(normalizeMotorFormValues(detail));
      setFormOpen(true);
    } catch (error) {
      const apiError = error instanceof ApiError ? error : null;
      if (apiError?.status === 404) {
        message.error('Policy not found. It may have been removed.');
      } else if (apiError?.status === 401) {
        message.error('Session expired. Please sign in again.');
        window.location.assign('/login');
      } else if (apiError?.status === 403) {
        message.error('You do not have permission to edit this motor policy.');
      } else {
        message.error(normalizeErrorMessage(error, 'Unable to load motor policy'));
      }
    } finally {
      setFormBusy(false);
    }
  };

  const openDetail = (policy: Policy) => {
    setSelectedPolicyId(policy.id);
    setDetailOpen(true);
  };

  const closeDetail = () => {
    setDetailOpen(false);
    setSelectedPolicyId(null);
  };

  const submitForm = async () => {
    try {
      const values = await form.validateFields();
      setFormError(null);
      setFieldErrors({});

      if (formMode === 'create') {
        createMutation.mutate({
          policyNumber: values.policyNumber.trim(),
          premiumAmount: Number(values.premiumAmount),
          coverageAmount: Number(values.coverageAmount),
          startDate: values.startDate,
          endDate: values.endDate,
          holderId: values.holderId,
          notes: values.notes?.trim() || undefined,
        });
        return;
      }

      if (!editingPolicy) return;

      const original = normalizeMotorFormValues(editingPolicy);
      const payload: UpdatePolicyPayload = {};

      if (values.policyNumber.trim() !== original.policyNumber) payload.policyNumber = values.policyNumber.trim();
      if (Number(values.premiumAmount) !== Number(original.premiumAmount)) payload.premiumAmount = Number(values.premiumAmount);
      if (Number(values.coverageAmount) !== Number(original.coverageAmount)) payload.coverageAmount = Number(values.coverageAmount);
      if (values.startDate !== original.startDate) payload.startDate = values.startDate;
      if (values.endDate !== original.endDate) payload.endDate = values.endDate;
      if (values.holderId !== original.holderId) payload.holderId = values.holderId;
      if (values.status && values.status !== original.status) payload.status = values.status;

      const oldNotes = (original.notes ?? '').trim();
      const nextNotes = (values.notes ?? '').trim();
      if (oldNotes !== nextNotes) payload.notes = nextNotes || undefined;

      if (Object.keys(payload).length === 0) {
        message.info('No changes to save');
        return;
      }

      updateMutation.mutate({
        policyId: editingPolicy.id,
        payload,
      });
    } catch {
      // Form validation errors are surfaced by Ant Design inline.
    }
  };

  const tableColumns: ColumnsType<Policy> = [
    {
      title: 'Policy Number',
      dataIndex: 'policyNumber',
      key: 'policyNumber',
      width: 180,
      render: (value: string) => <strong>{value}</strong>,
    },
    {
      title: 'Holder',
      key: 'holder',
      width: 205,
      render: (_value, row) => (
        <div className="policies-holder-cell">
          <Avatar size={28}>{holderName(row).charAt(0).toUpperCase()}</Avatar>
          <div>
            <div>{holderName(row)}</div>
            <small>{row.holder?.email ?? 'N/A'}</small>
          </div>
        </div>
      ),
    },
    {
      title: 'Premium',
      dataIndex: 'premiumAmount',
      key: 'premiumAmount',
      align: 'right',
      width: 125,
      render: (value: Policy['premiumAmount']) => toMoney(value),
    },
    {
      title: 'Coverage',
      dataIndex: 'coverageAmount',
      key: 'coverageAmount',
      align: 'right',
      width: 125,
      render: (value: Policy['coverageAmount']) => toMoney(value),
    },
    {
      title: 'Start Date',
      dataIndex: 'startDate',
      key: 'startDate',
      width: 120,
      render: (value: string) => toDate(value),
    },
    {
      title: 'End Date',
      dataIndex: 'endDate',
      key: 'endDate',
      width: 120,
      render: (value: string) => toDate(value),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (value: PolicyStatus) => <PolicyStatusBadge status={value} />,
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 78,
      fixed: 'right',
      render: (_value, row) => {
        const menuItems: MenuProps['items'] = [
          {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'View Policy',
            onClick: () => openDetail(row),
          },
          {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Edit Policy',
            disabled: !can('POLICIES', 'UPDATE'),
            onClick: () => { void openEdit(row); },
          },
          {
            key: 'delete',
            icon: <DeleteOutlined />,
            label: 'Soft Delete',
            danger: true,
            disabled: !can('POLICIES', 'DELETE'),
            onClick: () => {
              setDeleteTarget(row);
              setDeleteConfirmText('');
              setDeleteAck(false);
              setDeleteOpen(true);
            },
          },
        ];

        return (
          <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
            <Button type="text" icon={<MoreOutlined />} aria-label={`Actions for ${row.policyNumber}`} />
          </Dropdown>
        );
      },
    },
  ];

  if (queryError?.status === 403) {
    return <InlineForbidden title="Motor policies access denied" subtitle="You do not have permission to read motor policies." />;
  }

  return (
    <div className="policies-page">
      <div className="page-header-row">
        <div>
          <div className="page-title">Motor Policies</div>
          <div className="page-subtitle">Policy lifecycle, holder coverage, and status management for AUTO products</div>
        </div>
        <ProtectedAction resource="POLICIES" action="CREATE" mode="disable">
          <Button type="primary" icon={<PlusOutlined />} style={{ minHeight: 44 }} onClick={openCreate}>
            New Motor Policy
          </Button>
        </ProtectedAction>
      </div>

      {queryError && queryError.status !== 403 && (
        <Alert
          type="error"
          showIcon
          message="Unable to load motor policies"
          description={normalizeErrorMessage(queryError, 'Unknown error')}
        />
      )}

      <div className="table-card">
        <div className="policies-toolbar">
          {!mobile ? (
            <div className="policies-filters-row" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr auto' }}>
              <Input
                className="policies-filter-search"
                value={quickSearch}
                onChange={(event) => setQuickSearch(event.target.value)}
                placeholder="Search policy number or holder"
                prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
                allowClear
              />

              <Select
                className="policies-filter-item"
                value={statusFilter}
                options={statusOptions}
                onChange={setStatusFilter}
              />

              <Input
                className="policies-filter-item"
                value={filters.policyNumber}
                onChange={(event) => setFilters((prev) => ({ ...prev, policyNumber: event.target.value }))}
                placeholder="Policy number"
                allowClear
              />

              <Input
                className="policies-filter-item"
                value={filters.holderQuery}
                onChange={(event) => setFilters((prev) => ({ ...prev, holderQuery: event.target.value }))}
                placeholder="Holder name or email"
                allowClear
              />

              <Input
                className="policies-filter-item"
                type="date"
                value={filters.endDateFrom}
                onChange={(event) => setFilters((prev) => ({ ...prev, endDateFrom: event.target.value }))}
                aria-label="End date from"
              />

              <Button className="policies-filter-item" onClick={() => { setFilters(defaultFilters); setQuickSearch(''); setStatusFilter('ALL'); }}>
                Reset
              </Button>
            </div>
          ) : (
            <div className="policies-filters-mobile-head">
              <Input
                allowClear
                value={quickSearch}
                onChange={(event) => setQuickSearch(event.target.value)}
                placeholder="Search policy number or holder"
                className="policies-filter-search"
              />
              <Button icon={<FilterOutlined />} onClick={() => setMobileFiltersOpen(true)} style={{ minHeight: 44 }}>
                Filters
              </Button>
            </div>
          )}
        </div>

        <section>
          {motorPoliciesQuery.isLoading ? (
            <div style={{ padding: 16 }}><Typography.Text>Loading motor policies...</Typography.Text></div>
          ) : filteredPolicies.length === 0 ? (
            <div style={{ padding: '34px 14px' }}>
              <Empty description={listData.length === 0 ? 'No motor policies yet' : 'No motor policies match active filters'} />
            </div>
          ) : mobile ? (
            <div className="policies-cards-grid">
              {pagedPolicies.map((policy) => (
                <Card key={policy.id} className="policies-card" size="small">
                  <div className="policies-card-head">
                    <div>
                      <div className="policies-card-number">{policy.policyNumber}</div>
                      <div className="policies-card-holder">{holderName(policy)}</div>
                    </div>
                    <Space size={6}>
                      <PolicyStatusBadge status={policy.status} />
                      <Dropdown
                        menu={{
                          items: [
                            {
                              key: `view-${policy.id}`,
                              icon: <EyeOutlined />,
                              label: 'View Policy',
                              onClick: () => openDetail(policy),
                            },
                            {
                              key: `edit-${policy.id}`,
                              icon: <EditOutlined />,
                              label: 'Edit Policy',
                              disabled: !can('POLICIES', 'UPDATE'),
                              onClick: () => { void openEdit(policy); },
                            },
                            {
                              key: `delete-${policy.id}`,
                              icon: <DeleteOutlined />,
                              label: 'Soft Delete',
                              danger: true,
                              disabled: !can('POLICIES', 'DELETE'),
                              onClick: () => {
                                setDeleteTarget(policy);
                                setDeleteConfirmText('');
                                setDeleteAck(false);
                                setDeleteOpen(true);
                              },
                            },
                          ],
                        }}
                        trigger={['click']}
                        placement="bottomRight"
                      >
                        <Button type="text" icon={<MoreOutlined />} aria-label={`Actions for ${policy.policyNumber}`} />
                      </Dropdown>
                    </Space>
                  </div>

                  <Space direction="vertical" size={6} style={{ width: '100%' }}>
                    <div className="policies-card-meta-row">
                      <span>Premium</span>
                      <strong>{toMoney(policy.premiumAmount)}</strong>
                    </div>
                    <div className="policies-card-meta-row">
                      <span>Coverage</span>
                      <strong>{toMoney(policy.coverageAmount)}</strong>
                    </div>
                    <div className="policies-card-meta-row">
                      <span>Start</span>
                      <strong>{toDate(policy.startDate)}</strong>
                    </div>
                    <div className="policies-card-meta-row">
                      <span>End</span>
                      <strong>{toDate(policy.endDate)}</strong>
                    </div>
                  </Space>

                </Card>
              ))}
            </div>
          ) : (
            <Table
              rowKey="id"
              loading={motorPoliciesQuery.isFetching}
              columns={tableColumns}
              dataSource={pagedPolicies}
              pagination={false}
              scroll={{ x: 1080 }}
            />
          )}

          {filteredPolicies.length > pageSize && (
            <div style={{ padding: 12, borderTop: '1px solid var(--c-border)', display: 'flex', justifyContent: 'flex-end' }}>
              <Pagination
                current={currentPage}
                pageSize={pageSize}
                total={filteredPolicies.length}
                onChange={setCurrentPage}
                showSizeChanger={false}
              />
            </div>
          )}
        </section>
      </div>

      <Drawer
        title="Filters"
        placement="bottom"
        height="82vh"
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        destroyOnHidden
      >
        <Space direction="vertical" size={10} style={{ width: '100%' }}>
          <Input
            value={filters.policyNumber}
            onChange={(event) => setFilters((prev) => ({ ...prev, policyNumber: event.target.value }))}
            placeholder="Policy number"
            allowClear
          />
          <Input
            value={filters.holderQuery}
            onChange={(event) => setFilters((prev) => ({ ...prev, holderQuery: event.target.value }))}
            placeholder="Holder name or email"
            allowClear
          />
          <Row gutter={10}>
            <Col span={12}>
              <InputNumber
                value={filters.premiumMin}
                onChange={(value) => setFilters((prev) => ({ ...prev, premiumMin: value ?? undefined }))}
                placeholder="Premium min"
                min={0}
                style={{ width: '100%' }}
              />
            </Col>
            <Col span={12}>
              <InputNumber
                value={filters.premiumMax}
                onChange={(value) => setFilters((prev) => ({ ...prev, premiumMax: value ?? undefined }))}
                placeholder="Premium max"
                min={0}
                style={{ width: '100%' }}
              />
            </Col>
          </Row>

          <Row gutter={10}>
            <Col span={12}>
              <InputNumber
                value={filters.coverageMin}
                onChange={(value) => setFilters((prev) => ({ ...prev, coverageMin: value ?? undefined }))}
                placeholder="Coverage min"
                min={0}
                style={{ width: '100%' }}
              />
            </Col>
            <Col span={12}>
              <InputNumber
                value={filters.coverageMax}
                onChange={(value) => setFilters((prev) => ({ ...prev, coverageMax: value ?? undefined }))}
                placeholder="Coverage max"
                min={0}
                style={{ width: '100%' }}
              />
            </Col>
          </Row>

          <Input
            type="date"
            value={filters.startDateFrom}
            onChange={(event) => setFilters((prev) => ({ ...prev, startDateFrom: event.target.value }))}
            aria-label="Start date from"
          />
          <Input
            type="date"
            value={filters.startDateTo}
            onChange={(event) => setFilters((prev) => ({ ...prev, startDateTo: event.target.value }))}
            aria-label="Start date to"
          />
          <Input
            type="date"
            value={filters.endDateFrom}
            onChange={(event) => setFilters((prev) => ({ ...prev, endDateFrom: event.target.value }))}
            aria-label="End date from"
          />
          <Input
            type="date"
            value={filters.endDateTo}
            onChange={(event) => setFilters((prev) => ({ ...prev, endDateTo: event.target.value }))}
            aria-label="End date to"
          />

          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Button onClick={() => setFilters(defaultFilters)}>Reset</Button>
            <Button type="primary" onClick={() => setMobileFiltersOpen(false)}>Apply</Button>
          </Space>
        </Space>
      </Drawer>

      {mobile ? (
        <Drawer
          title={formMode === 'create' ? 'Create Motor Policy' : 'Edit Motor Policy'}
          open={formOpen}
          placement="right"
          width="100%"
          onClose={() => {
            if (createMutation.isPending || updateMutation.isPending || formBusy) return;
            setFormOpen(false);
          }}
          destroyOnHidden
          extra={<Tag color="blue">Type: AUTO</Tag>}
        >
          {formError && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 12 }}
              message="Could not save motor policy"
              description={formError}
            />
          )}
          <Form form={form} layout="vertical" requiredMark={false}>
            <Form.Item
              label="Policy Number"
              name="policyNumber"
              rules={[
                { required: true, message: 'Policy number is required' },
                { min: 6, message: 'Minimum 6 characters' },
                { max: 30, message: 'Maximum 30 characters' },
              ]}
              validateStatus={fieldErrors.policyNumber ? 'error' : undefined}
              help={fieldErrors.policyNumber?.[0]}
            >
              <Input maxLength={30} placeholder="MTR-2026-000431" />
            </Form.Item>

            {formMode === 'edit' && (
              <Form.Item label="Status" name="status" rules={[{ required: true, message: 'Status is required' }]}>
                <Select options={statusOptions.filter((item) => item.value !== 'ALL')} />
              </Form.Item>
            )}

            <Form.Item
              label="Premium Amount"
              name="premiumAmount"
              rules={[{ validator: decimalValidator('Premium amount') }]}
              validateStatus={fieldErrors.premiumAmount ? 'error' : undefined}
              help={fieldErrors.premiumAmount?.[0]}
            >
              <Input type="number" min={0} step="0.01" />
            </Form.Item>

            <Form.Item
              label="Coverage Amount"
              name="coverageAmount"
              rules={[{ validator: decimalValidator('Coverage amount') }]}
              validateStatus={fieldErrors.coverageAmount ? 'error' : undefined}
              help={fieldErrors.coverageAmount?.[0]}
            >
              <Input type="number" min={0} step="0.01" />
            </Form.Item>

            <Row gutter={10}>
              <Col span={12}>
                <Form.Item
                  label="Start Date"
                  name="startDate"
                  rules={[{ required: true, message: 'Start date is required' }]}
                  validateStatus={fieldErrors.startDate ? 'error' : undefined}
                  help={fieldErrors.startDate?.[0]}
                >
                  <Input type="date" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="End Date"
                  name="endDate"
                  dependencies={['startDate']}
                  rules={[
                    { required: true, message: 'End date is required' },
                    ({ getFieldValue }) => ({
                      validator: async (_rule, value) => {
                        const startDate = getFieldValue('startDate');
                        if (!value || !startDate) return;
                        if (new Date(value).getTime() < new Date(startDate).getTime()) {
                          throw new Error('End date must be on or after start date');
                        }
                      },
                    }),
                  ]}
                  validateStatus={fieldErrors.endDate ? 'error' : undefined}
                  help={fieldErrors.endDate?.[0]}
                >
                  <Input type="date" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              label="Holder"
              name="holderId"
              rules={[
                { required: true, message: 'Holder is required' },
                {
                  validator: async (_rule, value?: string) => {
                    if (!value) return;
                    if (!uuidRegex.test(value.trim())) {
                      throw new Error('Holder ID must be a valid UUID');
                    }
                  },
                },
              ]}
              validateStatus={fieldErrors.holderId ? 'error' : undefined}
              help={fieldErrors.holderId?.[0]}
            >
              <Select
                showSearch
                placeholder="Select holder"
                optionFilterProp="label"
                options={(usersQuery.data ?? []).map((user: User) => ({
                  value: user.id,
                  label: `${user.firstName} ${user.lastName} (${user.email})`,
                }))}
              />
            </Form.Item>

            <Form.Item
              label="Notes"
              name="notes"
              rules={[{ max: 500, message: 'Maximum 500 characters' }]}
              validateStatus={fieldErrors.notes ? 'error' : undefined}
              help={fieldErrors.notes?.[0]}
              extra="Motor metadata should be captured in this text note until vehicle fields are available server-side."
            >
              <Input.TextArea rows={4} maxLength={500} />
            </Form.Item>

            <Space direction="vertical" style={{ width: '100%' }}>
              <Button onClick={() => setFormOpen(false)} disabled={createMutation.isPending || updateMutation.isPending} style={{ minHeight: 44 }}>
                Cancel
              </Button>
              <Button
                type="primary"
                onClick={() => { void submitForm(); }}
                loading={createMutation.isPending || updateMutation.isPending || formBusy}
                style={{ minHeight: 44 }}
              >
                {formMode === 'create' ? 'Create Motor Policy' : 'Save Changes'}
              </Button>
            </Space>
          </Form>
        </Drawer>
      ) : (
        <Modal
          title={formMode === 'create' ? 'Create Motor Policy' : 'Edit Motor Policy'}
          open={formOpen}
          onCancel={() => {
            if (createMutation.isPending || updateMutation.isPending || formBusy) return;
            setFormOpen(false);
          }}
          footer={null}
          width={780}
          destroyOnHidden
        >
          <Tag color="blue" style={{ marginBottom: 12 }}>Policy Type locked to AUTO</Tag>
          {formError && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 12 }}
              message="Could not save motor policy"
              description={formError}
            />
          )}

          <Form form={form} layout="vertical" requiredMark={false}>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item
                  label="Policy Number"
                  name="policyNumber"
                  rules={[
                    { required: true, message: 'Policy number is required' },
                    { min: 6, message: 'Minimum 6 characters' },
                    { max: 30, message: 'Maximum 30 characters' },
                  ]}
                  validateStatus={fieldErrors.policyNumber ? 'error' : undefined}
                  help={fieldErrors.policyNumber?.[0]}
                >
                  <Input maxLength={30} placeholder="MTR-2026-000431" />
                </Form.Item>
              </Col>

              {formMode === 'edit' && (
                <Col span={12}>
                  <Form.Item label="Status" name="status" rules={[{ required: true, message: 'Status is required' }]}>
                    <Select options={statusOptions.filter((item) => item.value !== 'ALL')} />
                  </Form.Item>
                </Col>
              )}

              <Col span={12}>
                <Form.Item
                  label="Premium Amount"
                  name="premiumAmount"
                  rules={[{ validator: decimalValidator('Premium amount') }]}
                  validateStatus={fieldErrors.premiumAmount ? 'error' : undefined}
                  help={fieldErrors.premiumAmount?.[0]}
                >
                  <Input type="number" min={0} step="0.01" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="Coverage Amount"
                  name="coverageAmount"
                  rules={[{ validator: decimalValidator('Coverage amount') }]}
                  validateStatus={fieldErrors.coverageAmount ? 'error' : undefined}
                  help={fieldErrors.coverageAmount?.[0]}
                >
                  <Input type="number" min={0} step="0.01" />
                </Form.Item>
              </Col>

              <Col span={12}>
                <Form.Item
                  label="Start Date"
                  name="startDate"
                  rules={[{ required: true, message: 'Start date is required' }]}
                  validateStatus={fieldErrors.startDate ? 'error' : undefined}
                  help={fieldErrors.startDate?.[0]}
                >
                  <Input type="date" />
                </Form.Item>
              </Col>

              <Col span={12}>
                <Form.Item
                  label="End Date"
                  name="endDate"
                  dependencies={['startDate']}
                  rules={[
                    { required: true, message: 'End date is required' },
                    ({ getFieldValue }) => ({
                      validator: async (_rule, value) => {
                        const startDate = getFieldValue('startDate');
                        if (!value || !startDate) return;
                        if (new Date(value).getTime() < new Date(startDate).getTime()) {
                          throw new Error('End date must be on or after start date');
                        }
                      },
                    }),
                  ]}
                  validateStatus={fieldErrors.endDate ? 'error' : undefined}
                  help={fieldErrors.endDate?.[0]}
                >
                  <Input type="date" />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  label="Holder"
                  name="holderId"
                  rules={[
                    { required: true, message: 'Holder is required' },
                    {
                      validator: async (_rule, value?: string) => {
                        if (!value) return;
                        if (!uuidRegex.test(value.trim())) {
                          throw new Error('Holder ID must be a valid UUID');
                        }
                      },
                    },
                  ]}
                  validateStatus={fieldErrors.holderId ? 'error' : undefined}
                  help={fieldErrors.holderId?.[0]}
                >
                  <Select
                    showSearch
                    placeholder="Select holder"
                    optionFilterProp="label"
                    options={(usersQuery.data ?? []).map((user: User) => ({
                      value: user.id,
                      label: `${user.firstName} ${user.lastName} (${user.email})`,
                    }))}
                  />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  label="Notes"
                  name="notes"
                  rules={[{ max: 500, message: 'Maximum 500 characters' }]}
                  validateStatus={fieldErrors.notes ? 'error' : undefined}
                  help={fieldErrors.notes?.[0]}
                  extra="Motor metadata should be captured in this text note until vehicle fields are available server-side."
                >
                  <Input.TextArea rows={4} maxLength={500} />
                </Form.Item>
              </Col>
            </Row>

            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={() => setFormOpen(false)} disabled={createMutation.isPending || updateMutation.isPending}>
                Cancel
              </Button>
              <Button
                type="primary"
                onClick={() => { void submitForm(); }}
                loading={createMutation.isPending || updateMutation.isPending || formBusy}
              >
                {formMode === 'create' ? 'Create Motor Policy' : 'Save Changes'}
              </Button>
            </Space>
          </Form>
        </Modal>
      )}

      {mobile ? (
        <Drawer
          title={selectedPolicy ? selectedPolicy.policyNumber : 'Motor Policy'}
          open={detailOpen}
          placement="right"
          width="100%"
          onClose={closeDetail}
          destroyOnHidden
        >
          {detailQuery.isLoading && <Typography.Text>Loading policy detail...</Typography.Text>}
          {detailQuery.error instanceof ApiError && detailQuery.error.status === 404 && (
            <Result status="404" title="Policy not found" subTitle="This motor policy was removed or does not exist." />
          )}
          {detailQuery.error instanceof ApiError && detailQuery.error.status !== 404 && (
            <Alert type="error" showIcon message="Unable to load policy" description={detailQuery.error.message} />
          )}
          {!detailQuery.isLoading && !detailQuery.error && selectedPolicy && (
            <Space direction="vertical" style={{ width: '100%' }} size={12}>
              <PolicyStatusBadge status={selectedPolicy.status} />
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Holder">{holderName(selectedPolicy)}</Descriptions.Item>
                <Descriptions.Item label="Email">{selectedPolicy.holder?.email ?? 'N/A'}</Descriptions.Item>
                <Descriptions.Item label="Premium">{toMoney(selectedPolicy.premiumAmount)}</Descriptions.Item>
                <Descriptions.Item label="Coverage">{toMoney(selectedPolicy.coverageAmount)}</Descriptions.Item>
                <Descriptions.Item label="Start Date">{toDate(selectedPolicy.startDate)}</Descriptions.Item>
                <Descriptions.Item label="End Date">{toDate(selectedPolicy.endDate)}</Descriptions.Item>
                <Descriptions.Item label="Notes">{selectedPolicy.notes || 'No notes'}</Descriptions.Item>
              </Descriptions>
            </Space>
          )}
        </Drawer>
      ) : (
        <Modal
          title={selectedPolicy ? selectedPolicy.policyNumber : 'Motor Policy'}
          open={detailOpen}
          footer={null}
          onCancel={closeDetail}
          destroyOnHidden
        >
          {detailQuery.isLoading && <Typography.Text>Loading policy detail...</Typography.Text>}
          {detailQuery.error instanceof ApiError && detailQuery.error.status === 404 && (
            <Result status="404" title="Policy not found" subTitle="This motor policy was removed or does not exist." />
          )}
          {detailQuery.error instanceof ApiError && detailQuery.error.status !== 404 && (
            <Alert type="error" showIcon message="Unable to load policy" description={detailQuery.error.message} />
          )}
          {!detailQuery.isLoading && !detailQuery.error && selectedPolicy && (
            <Space direction="vertical" style={{ width: '100%' }} size={12}>
              <PolicyStatusBadge status={selectedPolicy.status} />
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Holder">{holderName(selectedPolicy)}</Descriptions.Item>
                <Descriptions.Item label="Email">{selectedPolicy.holder?.email ?? 'N/A'}</Descriptions.Item>
                <Descriptions.Item label="Premium">{toMoney(selectedPolicy.premiumAmount)}</Descriptions.Item>
                <Descriptions.Item label="Coverage">{toMoney(selectedPolicy.coverageAmount)}</Descriptions.Item>
                <Descriptions.Item label="Start Date">{toDate(selectedPolicy.startDate)}</Descriptions.Item>
                <Descriptions.Item label="End Date">{toDate(selectedPolicy.endDate)}</Descriptions.Item>
                <Descriptions.Item label="Notes">{selectedPolicy.notes || 'No notes'}</Descriptions.Item>
              </Descriptions>
            </Space>
          )}
        </Modal>
      )}

      <Modal
        title="Cancel motor policy"
        open={deleteOpen}
        onCancel={() => {
          if (softDeleteMutation.isPending) return;
          setDeleteOpen(false);
        }}
        onOk={() => {
          if (!deleteTarget) return;
          softDeleteMutation.mutate({
            policyId: deleteTarget.id,
            notes: `Cancelled on ${new Date().toISOString().slice(0, 10)} from Motor module by user action.`,
          });
        }}
        okText="Confirm Soft Delete"
        okButtonProps={{
          danger: true,
          loading: softDeleteMutation.isPending,
          disabled: !deleteTarget || deleteConfirmText.trim() !== (deleteTarget?.policyNumber ?? '') || !deleteAck,
        }}
        cancelButtonProps={{ disabled: softDeleteMutation.isPending }}
        destroyOnHidden
      >
        <Typography.Paragraph>
          Policy <strong>{deleteTarget?.policyNumber ?? 'selected policy'}</strong> will be marked as <strong>CANCELLED</strong>.
        </Typography.Paragraph>
        <Typography.Paragraph type="secondary" style={{ marginTop: -4 }}>
          This action is permanent for active lifecycle operations. To continue, type the exact policy number and acknowledge.
        </Typography.Paragraph>
        <Input
          value={deleteConfirmText}
          onChange={(event) => setDeleteConfirmText(event.target.value)}
          placeholder="Type policy number to confirm"
          aria-label="Type policy number"
        />
        <Checkbox checked={deleteAck} onChange={(event) => setDeleteAck(event.target.checked)} style={{ marginTop: 12 }}>
          I understand this performs a soft delete by setting status to CANCELLED.
        </Checkbox>
      </Modal>
    </div>
  );
};

export default MotorInsurance;
