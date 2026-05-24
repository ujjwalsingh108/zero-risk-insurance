import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Col,
  Descriptions,
  Drawer,
  Dropdown,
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
  Typography,
  message,
} from 'antd';
import type { MenuProps } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FilterOutlined,
  MoreOutlined,
  PlusOutlined,
  RollbackOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { ApiError, toNumber } from '../../api';
import {
  createNonMotorPolicy,
  fetchNonMotorHolders,
  fetchNonMotorPolicies,
  fetchNonMotorPolicyById,
  NON_MOTOR_TYPES,
  restoreNonMotorPolicy,
  softDeleteNonMotorPolicy,
  updateNonMotorPolicy,
  type NonMotorPolicyType,
} from '../../api/nonmotor';
import type {
  CreatePolicyPayload,
  Policy,
  PolicyStatus,
  UpdatePolicyPayload,
  User,
} from '../../api/types';
import ProtectedAction from '../../auth/ProtectedAction';
import { useAuth } from '../../auth/AuthContext';
import { InlineForbidden } from '../../auth/ProtectedRoute';
import PolicyStatusBadge from '../../components/policies/PolicyStatusBadge';
import '../policies/policies.css';

type StatusFilter = 'ALL' | PolicyStatus;
type TypeFilter = 'ALL' | NonMotorPolicyType;

interface NonMotorFilters {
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

interface NonMotorFormValues {
  policyNumber: string;
  type: NonMotorPolicyType;
  premiumAmount: number;
  coverageAmount: number;
  startDate: string;
  endDate: string;
  holderId: string;
  status?: PolicyStatus;
  notes?: string;
}

const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toMoney(value: unknown): string {
  const parsed = toNumber(value);
  return new Intl.NumberFormat('en-MU', {
    style: 'currency',
    currency: 'MUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(parsed);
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
    } else if (text.includes('type')) {
      mapped.type = [...(mapped.type ?? []), line];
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

const statusOptions: Array<{ label: string; value: StatusFilter }> = [
  { label: 'All statuses', value: 'ALL' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Expired', value: 'EXPIRED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const nonMotorTypeOptions = NON_MOTOR_TYPES.map((type) => ({ label: type, value: type }));

function parseNumberParam(value: string | null): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeNonMotorFormValues(policy: Policy): NonMotorFormValues {
  return {
    policyNumber: policy.policyNumber,
    type: policy.type as NonMotorPolicyType,
    premiumAmount: toNumber(policy.premiumAmount),
    coverageAmount: toNumber(policy.coverageAmount),
    startDate: policy.startDate.slice(0, 10),
    endDate: policy.endDate.slice(0, 10),
    holderId: policy.holderId,
    status: policy.status,
    notes: policy.notes ?? '',
  };
}

const NonMotorInsurance: React.FC = () => {
  const screens = Grid.useBreakpoint();
  const mobile = !screens.md;
  const queryClient = useQueryClient();
  const { can } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(() => searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => {
    const status = searchParams.get('status');
    if (status === 'ACTIVE' || status === 'PENDING' || status === 'EXPIRED' || status === 'CANCELLED') return status;
    return 'ALL';
  });
  const [typeFilter, setTypeFilter] = useState<TypeFilter>(() => {
    const type = searchParams.get('type');
    if (type && NON_MOTOR_TYPES.includes(type as NonMotorPolicyType)) return type as NonMotorPolicyType;
    return 'ALL';
  });

  const [filters, setFilters] = useState<NonMotorFilters>(() => ({
    policyNumber: searchParams.get('policyNumber') ?? '',
    holderQuery: searchParams.get('holder') ?? '',
    premiumMin: parseNumberParam(searchParams.get('premiumMin')),
    premiumMax: parseNumberParam(searchParams.get('premiumMax')),
    coverageMin: parseNumberParam(searchParams.get('coverageMin')),
    coverageMax: parseNumberParam(searchParams.get('coverageMax')),
    startDateFrom: searchParams.get('startDateFrom') ?? '',
    startDateTo: searchParams.get('startDateTo') ?? '',
    endDateFrom: searchParams.get('endDateFrom') ?? '',
    endDateTo: searchParams.get('endDateTo') ?? '',
  }));

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(() => {
    const page = Number(searchParams.get('page') ?? '1');
    return Number.isFinite(page) && page > 0 ? page : 1;
  });
  const pageSize = mobile ? 6 : 10;

  const [form] = Form.useForm<NonMotorFormValues>();
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formBusy, setFormBusy] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);

  const [softDeleteTarget, setSoftDeleteTarget] = useState<Policy | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<Policy | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (typeFilter !== 'ALL') params.set('type', typeFilter);
    if (filters.policyNumber.trim()) params.set('policyNumber', filters.policyNumber.trim());
    if (filters.holderQuery.trim()) params.set('holder', filters.holderQuery.trim());
    if (typeof filters.premiumMin === 'number') params.set('premiumMin', String(filters.premiumMin));
    if (typeof filters.premiumMax === 'number') params.set('premiumMax', String(filters.premiumMax));
    if (typeof filters.coverageMin === 'number') params.set('coverageMin', String(filters.coverageMin));
    if (typeof filters.coverageMax === 'number') params.set('coverageMax', String(filters.coverageMax));
    if (filters.startDateFrom) params.set('startDateFrom', filters.startDateFrom);
    if (filters.startDateTo) params.set('startDateTo', filters.startDateTo);
    if (filters.endDateFrom) params.set('endDateFrom', filters.endDateFrom);
    if (filters.endDateTo) params.set('endDateTo', filters.endDateTo);
    if (currentPage > 1) params.set('page', String(currentPage));

    if (params.toString() !== searchParams.toString()) {
      setSearchParams(params, { replace: true });
    }
  }, [search, statusFilter, typeFilter, filters, currentPage, searchParams, setSearchParams]);

  const statusQuery = statusFilter === 'ALL' ? undefined : statusFilter;

  const nonMotorPoliciesQuery = useQuery({
    queryKey: ['non-motor-policies', 'list', statusFilter],
    queryFn: () => fetchNonMotorPolicies(statusQuery),
  });

  const usersQuery = useQuery({
    queryKey: ['non-motor-policies', 'holders'],
    queryFn: fetchNonMotorHolders,
  });

  const detailQuery = useQuery({
    queryKey: ['non-motor-policies', 'detail', selectedPolicyId],
    queryFn: () => fetchNonMotorPolicyById(selectedPolicyId!),
    enabled: detailOpen && Boolean(selectedPolicyId),
  });

  useEffect(() => {
    if (nonMotorPoliciesQuery.error instanceof ApiError && nonMotorPoliciesQuery.error.status === 401) {
      message.error('Session expired. Please sign in again.');
      window.location.assign('/login');
    }
  }, [nonMotorPoliciesQuery.error]);

  const listData = useMemo(() => (nonMotorPoliciesQuery.data ?? []).filter((policy) => NON_MOTOR_TYPES.includes(policy.type as NonMotorPolicyType)), [nonMotorPoliciesQuery.data]);

  const policyMatchesFilters = (policy: Policy, activeFilters: NonMotorFilters, activeSearch: string, activeType: TypeFilter) => {
    if (!NON_MOTOR_TYPES.includes(policy.type as NonMotorPolicyType)) return false;

    if (activeType !== 'ALL' && policy.type !== activeType) return false;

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

    const premium = toNumber(policy.premiumAmount);
    const coverage = toNumber(policy.coverageAmount);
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
    .filter((policy) => policyMatchesFilters(policy, filters, search, typeFilter))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()), [listData, filters, search, typeFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, typeFilter, filters]);

  const pagedPolicies = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPolicies.slice(start, start + pageSize);
  }, [filteredPolicies, currentPage, pageSize]);

  const selectedPolicy = useMemo(() => {
    if (!selectedPolicyId) return null;
    return detailQuery.data ?? listData.find((policy) => policy.id === selectedPolicyId) ?? null;
  }, [detailQuery.data, listData, selectedPolicyId]);

  const patchPolicyInCaches = (updated: Policy) => {
    const listCaches = queryClient.getQueriesData<Policy[]>({ queryKey: ['non-motor-policies', 'list'] });

    listCaches.forEach(([cacheKey, current]) => {
      if (!current) return;
      const cacheStatus = (cacheKey[2] as StatusFilter | undefined) ?? 'ALL';

      if (cacheStatus !== 'ALL' && cacheStatus !== updated.status) {
        queryClient.setQueryData(cacheKey, current.filter((row) => row.id !== updated.id));
        return;
      }

      const existingIndex = current.findIndex((row) => row.id === updated.id);
      if (existingIndex >= 0) {
        const next = [...current];
        next[existingIndex] = updated;
        queryClient.setQueryData(cacheKey, next);
      } else {
        queryClient.setQueryData(cacheKey, [updated, ...current]);
      }
    });

    queryClient.setQueryData(['non-motor-policies', 'detail', updated.id], updated);
  };

  const createMutation = useMutation({
    mutationFn: (payload: CreatePolicyPayload) => createNonMotorPolicy(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['non-motor-policies', 'list'] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['non-motor-policies', 'list'] });
      const now = new Date().toISOString();
      const optimisticId = `temp-${Date.now()}`;
      const holder = usersQuery.data?.find((user) => user.id === payload.holderId);

      const optimisticPolicy: Policy = {
        id: optimisticId,
        policyNumber: payload.policyNumber,
        type: payload.type,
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
        if (!policyMatchesFilters(optimisticPolicy, filters, search, typeFilter)) return;
        queryClient.setQueryData<Policy[]>(cacheKey, [optimisticPolicy, ...current]);
      });

      return { previousLists, optimisticId };
    },
    onError: (error, _payload, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, oldData]) => {
        queryClient.setQueryData(cacheKey, oldData);
      });

      setFormError(normalizeErrorMessage(error, 'Unable to create non-motor policy'));
      setFieldErrors(extractFieldErrors(error));
    },
    onSuccess: (created, _payload, context) => {
      const listCaches = queryClient.getQueriesData<Policy[]>({ queryKey: ['non-motor-policies', 'list'] });
      listCaches.forEach(([cacheKey, current]) => {
        if (!current) return;
        const replaced = current.map((row) => (row.id === context?.optimisticId ? created : row));
        const exists = replaced.some((row) => row.id === created.id);
        const keyStatus = cacheKey[2] as StatusFilter | undefined;
        const matchesStatus = !keyStatus || keyStatus === 'ALL' || keyStatus === created.status;

        if (!exists && matchesStatus && policyMatchesFilters(created, filters, search, typeFilter)) {
          queryClient.setQueryData(cacheKey, [created, ...replaced]);
          return;
        }

        queryClient.setQueryData(cacheKey, replaced);
      });

      queryClient.setQueryData(['non-motor-policies', 'detail', created.id], created);
      setFormOpen(false);
      setEditingPolicy(null);
      setFormError(null);
      setFieldErrors({});
      message.success('Non-motor policy created');
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['non-motor-policies', 'list'], refetchType: 'inactive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ policyId, payload }: { policyId: string; payload: UpdatePolicyPayload }) => updateNonMotorPolicy(policyId, payload),
    onMutate: async ({ policyId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['non-motor-policies', 'list'] });
      await queryClient.cancelQueries({ queryKey: ['non-motor-policies', 'detail', policyId] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['non-motor-policies', 'list'] });
      const previousDetail = queryClient.getQueryData<Policy>(['non-motor-policies', 'detail', policyId]);

      previousLists.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData<Policy[]>(
          cacheKey,
          current.map((row) => (row.id === policyId ? { ...row, ...payload } : row)),
        );
      });

      if (previousDetail) {
        queryClient.setQueryData<Policy>(['non-motor-policies', 'detail', policyId], { ...previousDetail, ...payload });
      }

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, oldData]) => {
        queryClient.setQueryData(cacheKey, oldData);
      });

      if (context?.previousDetail) {
        queryClient.setQueryData(['non-motor-policies', 'detail', variables.policyId], context.previousDetail);
      }

      setFormError(normalizeErrorMessage(error, 'Unable to update non-motor policy'));
      setFieldErrors(extractFieldErrors(error));
    },
    onSuccess: (updated) => {
      patchPolicyInCaches(updated);
      setFormOpen(false);
      setEditingPolicy(null);
      setFormError(null);
      setFieldErrors({});
      message.success('Non-motor policy updated');
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['non-motor-policies', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['non-motor-policies', 'detail', variables.policyId], refetchType: 'inactive' });
    },
  });

  const softDeleteMutation = useMutation({
    mutationFn: ({ policyId, notes }: { policyId: string; notes?: string }) => softDeleteNonMotorPolicy(policyId, notes),
    onMutate: async ({ policyId }) => {
      await queryClient.cancelQueries({ queryKey: ['non-motor-policies', 'list'] });
      await queryClient.cancelQueries({ queryKey: ['non-motor-policies', 'detail', policyId] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['non-motor-policies', 'list'] });
      const previousDetail = queryClient.getQueryData<Policy>(['non-motor-policies', 'detail', policyId]);

      previousLists.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData(
          cacheKey,
          current.map((row) => (row.id === policyId ? { ...row, status: 'CANCELLED' as const } : row)),
        );
      });

      if (previousDetail) {
        queryClient.setQueryData(['non-motor-policies', 'detail', policyId], { ...previousDetail, status: 'CANCELLED' });
      }

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, oldData]) => {
        queryClient.setQueryData(cacheKey, oldData);
      });
      if (context?.previousDetail) {
        queryClient.setQueryData(['non-motor-policies', 'detail', variables.policyId], context.previousDetail);
      }
      message.error(normalizeErrorMessage(error, 'Unable to soft delete policy'));
    },
    onSuccess: (updated) => {
      patchPolicyInCaches(updated);
      setSoftDeleteTarget(null);
      message.success('Policy moved to cancelled status');
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['non-motor-policies', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['non-motor-policies', 'detail', variables.policyId], refetchType: 'inactive' });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: ({ policyId, notes }: { policyId: string; notes?: string }) => restoreNonMotorPolicy(policyId, notes),
    onMutate: async ({ policyId }) => {
      await queryClient.cancelQueries({ queryKey: ['non-motor-policies', 'list'] });
      await queryClient.cancelQueries({ queryKey: ['non-motor-policies', 'detail', policyId] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['non-motor-policies', 'list'] });
      const previousDetail = queryClient.getQueryData<Policy>(['non-motor-policies', 'detail', policyId]);

      previousLists.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData(
          cacheKey,
          current.map((row) => (row.id === policyId ? { ...row, status: 'ACTIVE' as const } : row)),
        );
      });

      if (previousDetail) {
        queryClient.setQueryData(['non-motor-policies', 'detail', policyId], { ...previousDetail, status: 'ACTIVE' });
      }

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, oldData]) => {
        queryClient.setQueryData(cacheKey, oldData);
      });
      if (context?.previousDetail) {
        queryClient.setQueryData(['non-motor-policies', 'detail', variables.policyId], context.previousDetail);
      }
      message.error(normalizeErrorMessage(error, 'Unable to restore policy'));
    },
    onSuccess: (updated) => {
      patchPolicyInCaches(updated);
      setRestoreTarget(null);
      message.success('Policy restored to active');
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['non-motor-policies', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['non-motor-policies', 'detail', variables.policyId], refetchType: 'inactive' });
    },
  });

  const queryError = nonMotorPoliciesQuery.error instanceof ApiError ? nonMotorPoliciesQuery.error : null;

  const openCreate = () => {
    setFormMode('create');
    setEditingPolicy(null);
    setFormError(null);
    setFieldErrors({});
    form.resetFields();
    form.setFieldsValue({
      policyNumber: '',
      type: 'HOME',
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
        queryKey: ['non-motor-policies', 'detail', policy.id],
        queryFn: () => fetchNonMotorPolicyById(policy.id),
        staleTime: 30_000,
      });

      if (!NON_MOTOR_TYPES.includes(detail.type as NonMotorPolicyType)) {
        message.error('Selected policy is not a non-motor policy');
        return;
      }

      setEditingPolicy(detail);
      form.resetFields();
      form.setFieldsValue(normalizeNonMotorFormValues(detail));
      setFormOpen(true);
    } catch (error) {
      const apiError = error instanceof ApiError ? error : null;
      if (apiError?.status === 404) {
        message.error('Policy not found. It may have been removed.');
      } else if (apiError?.status === 401) {
        message.error('Session expired. Please sign in again.');
        window.location.assign('/login');
      } else if (apiError?.status === 403) {
        message.error('You do not have permission to edit this policy.');
      } else {
        message.error(normalizeErrorMessage(error, 'Unable to load non-motor policy'));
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

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setFilters({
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
    });
  };

  const submitForm = async () => {
    try {
      const values = await form.validateFields();
      setFormError(null);
      setFieldErrors({});

      if (formMode === 'create') {
        createMutation.mutate({
          policyNumber: values.policyNumber.trim(),
          type: values.type,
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

      const original = normalizeNonMotorFormValues(editingPolicy);
      const payload: UpdatePolicyPayload = {};

      if (values.policyNumber.trim() !== original.policyNumber) payload.policyNumber = values.policyNumber.trim();
      if (values.type !== original.type) payload.type = values.type;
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
      // Form validation errors are surfaced inline.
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
      title: 'Type',
      dataIndex: 'type',
      key: 'type',
      width: 130,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (value: PolicyStatus) => <PolicyStatusBadge status={value} />,
    },
    {
      title: 'Premium',
      dataIndex: 'premiumAmount',
      key: 'premiumAmount',
      align: 'right',
      width: 140,
      render: (value: Policy['premiumAmount']) => toMoney(value),
    },
    {
      title: 'Coverage',
      dataIndex: 'coverageAmount',
      key: 'coverageAmount',
      align: 'right',
      width: 140,
      render: (value: Policy['coverageAmount']) => toMoney(value),
    },
    {
      title: 'Start Date',
      dataIndex: 'startDate',
      key: 'startDate',
      width: 130,
      render: (value: string) => toDate(value),
    },
    {
      title: 'End Date',
      dataIndex: 'endDate',
      key: 'endDate',
      width: 130,
      render: (value: string) => toDate(value),
    },
    {
      title: 'Holder',
      key: 'holder',
      width: 250,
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
      title: 'Created',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 130,
      render: (value: string) => toDate(value),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 80,
      fixed: 'right',
      render: (_value, row) => {
        const isCancelled = row.status === 'CANCELLED';

        const menuItems: MenuProps['items'] = [
          {
            key: 'view',
            icon: <EyeOutlined />,
            label: 'View',
            onClick: () => openDetail(row),
          },
          {
            key: 'edit',
            icon: <EditOutlined />,
            label: 'Edit',
            disabled: !can('POLICIES', 'UPDATE'),
            onClick: () => { void openEdit(row); },
          },
          isCancelled
            ? {
                key: 'restore',
                icon: <RollbackOutlined />,
                label: 'Restore',
                disabled: !can('POLICIES', 'UPDATE'),
                onClick: () => setRestoreTarget(row),
              }
            : {
                key: 'soft-delete',
                icon: <DeleteOutlined />,
                label: 'Soft Delete',
                danger: true,
                disabled: !can('POLICIES', 'UPDATE'),
                onClick: () => setSoftDeleteTarget(row),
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
    return (
      <InlineForbidden
        title="Non-motor policies access denied"
        subtitle="You do not have permission to read non-motor policies."
      />
    );
  }

  return (
    <div className="policies-page">
      <div className="page-header-row">
        <div>
          <div className="page-title">Non-Motor Policies</div>
          <div className="page-subtitle">Policy lifecycle for Home, Life, Health, and Commercial products</div>
        </div>
        <ProtectedAction resource="POLICIES" action="CREATE" mode="disable">
          <Button type="primary" icon={<PlusOutlined />} style={{ minHeight: 44 }} onClick={openCreate}>
            New Non-Motor Policy
          </Button>
        </ProtectedAction>
      </div>

      {queryError && queryError.status !== 403 && (
        <Alert
          type="error"
          showIcon
          message="Unable to load non-motor policies"
          description={normalizeErrorMessage(queryError, 'Unknown error')}
        />
      )}

      <div className="table-card">
        <div className="policies-toolbar">
          {!mobile ? (
            <div className="policies-filters-row" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr auto' }}>
              <Input
                className="policies-filter-search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search policy number or holder"
                prefix={<SearchOutlined style={{ color: '#94A3B8' }} />}
                allowClear
                aria-label="Search policy number holder or email"
              />

              <Select
                className="policies-filter-item"
                value={statusFilter}
                options={statusOptions}
                onChange={setStatusFilter}
                aria-label="Filter by status"
              />

              <Select
                className="policies-filter-item"
                value={typeFilter}
                options={[{ label: 'All types', value: 'ALL' }, ...nonMotorTypeOptions]}
                onChange={setTypeFilter}
                aria-label="Filter by type"
              />

              <Input
                className="policies-filter-item"
                value={filters.holderQuery}
                onChange={(event) => setFilters((prev) => ({ ...prev, holderQuery: event.target.value }))}
                placeholder="Holder name or email"
                allowClear
                aria-label="Filter by holder"
              />

              <Input
                className="policies-filter-item"
                type="date"
                value={filters.endDateFrom}
                onChange={(event) => setFilters((prev) => ({ ...prev, endDateFrom: event.target.value }))}
                aria-label="End date from"
              />

              <Button className="policies-filter-item" onClick={resetFilters}>
                Reset
              </Button>
            </div>
          ) : (
            <div className="policies-filters-mobile-head">
              <Input
                allowClear
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search policy number or holder"
                className="policies-filter-search"
                aria-label="Search policy number holder or email"
              />
              <Button icon={<FilterOutlined />} onClick={() => setMobileFiltersOpen(true)} style={{ minHeight: 44 }}>
                Filters
              </Button>
            </div>
          )}
        </div>

        {nonMotorPoliciesQuery.isLoading ? (
          <div style={{ padding: 16 }}><Typography.Text>Loading non-motor policies...</Typography.Text></div>
        ) : filteredPolicies.length === 0 ? (
          <div style={{ padding: '34px 14px' }}>
            <Empty description={listData.length === 0 ? 'No non-motor policies yet' : 'No non-motor policies match active filters'} />
          </div>
        ) : mobile ? (
          <div className="policies-cards-grid">
            {pagedPolicies.map((policy) => {
              const isCancelled = policy.status === 'CANCELLED';
              const cardMenuItems: MenuProps['items'] = [
                {
                  key: `view-${policy.id}`,
                  icon: <EyeOutlined />,
                  label: 'View',
                  onClick: () => openDetail(policy),
                },
                {
                  key: `edit-${policy.id}`,
                  icon: <EditOutlined />,
                  label: 'Edit',
                  disabled: !can('POLICIES', 'UPDATE'),
                  onClick: () => { void openEdit(policy); },
                },
                isCancelled
                  ? {
                      key: `restore-${policy.id}`,
                      icon: <RollbackOutlined />,
                      label: 'Restore',
                      disabled: !can('POLICIES', 'UPDATE'),
                      onClick: () => setRestoreTarget(policy),
                    }
                  : {
                      key: `soft-delete-${policy.id}`,
                      icon: <DeleteOutlined />,
                      label: 'Soft Delete',
                      danger: true,
                      disabled: !can('POLICIES', 'UPDATE'),
                      onClick: () => setSoftDeleteTarget(policy),
                    },
              ];

              return (
                <Card key={policy.id} className="policies-card" size="small">
                  <div className="policies-card-head">
                    <div>
                      <div className="policies-card-number">{policy.policyNumber}</div>
                      <div className="policies-card-holder">{holderName(policy)}</div>
                    </div>
                    <Space size={6}>
                      <PolicyStatusBadge status={policy.status} />
                      <Dropdown menu={{ items: cardMenuItems }} trigger={['click']} placement="bottomRight">
                        <Button type="text" icon={<MoreOutlined />} aria-label={`Actions for ${policy.policyNumber}`} />
                      </Dropdown>
                    </Space>
                  </div>

                  <Space direction="vertical" size={6} style={{ width: '100%' }}>
                    <div className="policies-card-meta-row">
                      <span>Type</span>
                      <strong>{policy.type}</strong>
                    </div>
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
              );
            })}
          </div>
        ) : (
          <Table
            rowKey="id"
            sticky
            loading={nonMotorPoliciesQuery.isFetching}
            columns={tableColumns}
            dataSource={pagedPolicies}
            pagination={false}
            scroll={{ x: 1450, y: 520 }}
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
          <Select
            value={statusFilter}
            options={statusOptions}
            onChange={setStatusFilter}
            aria-label="Filter by status"
          />
          <Select
            value={typeFilter}
            options={[{ label: 'All types', value: 'ALL' }, ...nonMotorTypeOptions]}
            onChange={setTypeFilter}
            aria-label="Filter by type"
          />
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
            <Button onClick={resetFilters}>Reset</Button>
            <Button type="primary" onClick={() => setMobileFiltersOpen(false)}>Apply</Button>
          </Space>
        </Space>
      </Drawer>

      {mobile ? (
        <Drawer
          title={formMode === 'create' ? 'Create Non-Motor Policy' : 'Edit Non-Motor Policy'}
          open={formOpen}
          placement="right"
          width="100%"
          onClose={() => {
            if (createMutation.isPending || updateMutation.isPending || formBusy) return;
            setFormOpen(false);
          }}
          destroyOnHidden
        >
          {formError && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 12 }}
              message="Could not save non-motor policy"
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
              <Input maxLength={30} placeholder="HOME-2026-000341" />
            </Form.Item>

            <Form.Item
              label="Type"
              name="type"
              rules={[{ required: true, message: 'Type is required' }]}
              validateStatus={fieldErrors.type ? 'error' : undefined}
              help={fieldErrors.type?.[0]}
            >
              <Select options={nonMotorTypeOptions} />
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
                {formMode === 'create' ? 'Create Non-Motor Policy' : 'Save Changes'}
              </Button>
            </Space>
          </Form>
        </Drawer>
      ) : (
        <Modal
          title={formMode === 'create' ? 'Create Non-Motor Policy' : 'Edit Non-Motor Policy'}
          open={formOpen}
          onCancel={() => {
            if (createMutation.isPending || updateMutation.isPending || formBusy) return;
            setFormOpen(false);
          }}
          footer={null}
          width={820}
          destroyOnHidden
        >
          {formError && (
            <Alert
              type="error"
              showIcon
              style={{ marginBottom: 12 }}
              message="Could not save non-motor policy"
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
                  <Input maxLength={30} placeholder="HOME-2026-000341" />
                </Form.Item>
              </Col>

              <Col span={12}>
                <Form.Item
                  label="Type"
                  name="type"
                  rules={[{ required: true, message: 'Type is required' }]}
                  validateStatus={fieldErrors.type ? 'error' : undefined}
                  help={fieldErrors.type?.[0]}
                >
                  <Select options={nonMotorTypeOptions} />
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
                {formMode === 'create' ? 'Create Non-Motor Policy' : 'Save Changes'}
              </Button>
            </Space>
          </Form>
        </Modal>
      )}

      {mobile ? (
        <Drawer
          title={selectedPolicy ? selectedPolicy.policyNumber : 'Non-Motor Policy'}
          open={detailOpen}
          placement="right"
          width="100%"
          onClose={closeDetail}
          destroyOnHidden
        >
          {detailQuery.isLoading && <Typography.Text>Loading policy detail...</Typography.Text>}
          {detailQuery.error instanceof ApiError && detailQuery.error.status === 404 && (
            <Result status="404" title="Policy not found" subTitle="This policy was removed or does not exist." />
          )}
          {detailQuery.error instanceof ApiError && detailQuery.error.status !== 404 && (
            <Alert type="error" showIcon message="Unable to load policy" description={detailQuery.error.message} />
          )}
          {!detailQuery.isLoading && !detailQuery.error && selectedPolicy && (
            <Space direction="vertical" style={{ width: '100%' }} size={12}>
              <PolicyStatusBadge status={selectedPolicy.status} />
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Type">{selectedPolicy.type}</Descriptions.Item>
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
          title={selectedPolicy ? selectedPolicy.policyNumber : 'Non-Motor Policy'}
          open={detailOpen}
          footer={null}
          onCancel={closeDetail}
          destroyOnHidden
        >
          {detailQuery.isLoading && <Typography.Text>Loading policy detail...</Typography.Text>}
          {detailQuery.error instanceof ApiError && detailQuery.error.status === 404 && (
            <Result status="404" title="Policy not found" subTitle="This policy was removed or does not exist." />
          )}
          {detailQuery.error instanceof ApiError && detailQuery.error.status !== 404 && (
            <Alert type="error" showIcon message="Unable to load policy" description={detailQuery.error.message} />
          )}
          {!detailQuery.isLoading && !detailQuery.error && selectedPolicy && (
            <Space direction="vertical" style={{ width: '100%' }} size={12}>
              <PolicyStatusBadge status={selectedPolicy.status} />
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Type">{selectedPolicy.type}</Descriptions.Item>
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
        title="Soft delete non-motor policy"
        open={Boolean(softDeleteTarget)}
        onCancel={() => setSoftDeleteTarget(null)}
        onOk={() => {
          if (!softDeleteTarget) return;
          softDeleteMutation.mutate({
            policyId: softDeleteTarget.id,
            notes: 'Soft deleted from active portfolio.',
          });
        }}
        okText="Soft Delete"
        okButtonProps={{
          danger: true,
          loading: softDeleteMutation.isPending,
        }}
        destroyOnHidden
      >
        <Typography.Paragraph>
          Policy <strong>{softDeleteTarget?.policyNumber ?? 'selected policy'}</strong> will be moved to <strong>CANCELLED</strong>.
        </Typography.Paragraph>
      </Modal>

      <Modal
        title="Restore policy"
        open={Boolean(restoreTarget)}
        onCancel={() => setRestoreTarget(null)}
        onOk={() => {
          if (!restoreTarget) return;
          restoreMutation.mutate({
            policyId: restoreTarget.id,
            notes: 'Policy restored.',
          });
        }}
        okText="Restore"
        okButtonProps={{
          loading: restoreMutation.isPending,
        }}
        destroyOnHidden
      >
        <Typography.Paragraph>
          Policy <strong>{restoreTarget?.policyNumber ?? 'selected policy'}</strong> will be restored to <strong>ACTIVE</strong>.
        </Typography.Paragraph>
      </Modal>
    </div>
  );
};

export default NonMotorInsurance;
