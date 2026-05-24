import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Descriptions,
  Drawer,
  Empty,
  Grid,
  Modal,
  Result,
  Space,
  Skeleton,
  Typography,
  message,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  ApiError,
  createPolicy,
  fetchPolicies,
  fetchPolicyById,
  fetchUsers,
  updatePolicy,
} from '../../api';
import type {
  CreatePolicyPayload,
  Policy,
  PolicyStatus,
  PolicyType,
  UpdatePolicyPayload,
} from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { InlineForbidden } from '../../auth/ProtectedRoute';
import ProtectedAction from '../../auth/ProtectedAction';
import DeletePolicyDialog from '../../components/policies/DeletePolicyDialog';
import PoliciesFilters from '../../components/policies/PoliciesFilters';
import PoliciesTable from '../../components/policies/PoliciesTable';
import PolicyForm, { type PolicyFormValues } from '../../components/policies/PolicyForm';
import PolicyStatusBadge from '../../components/policies/PolicyStatusBadge';
import './policies.css';

type PolicyStatusFilter = 'ALL' | PolicyStatus;
type PolicyTypeFilter = 'ALL' | PolicyType;

function normalizeErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

function normalizePolicyFormValues(policy: Policy): PolicyFormValues {
  return {
    policyNumber: policy.policyNumber,
    type: policy.type,
    status: policy.status,
    premiumAmount: Number(policy.premiumAmount),
    coverageAmount: Number(policy.coverageAmount),
    startDate: policy.startDate.slice(0, 10),
    endDate: policy.endDate.slice(0, 10),
    holderId: policy.holderId,
    notes: policy.notes ?? '',
  };
}

function extractPolicyFieldErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError)) return {};

  const payload = error.payload as { message?: unknown } | undefined;
  const raw = payload?.message;
  const messages = typeof raw === 'string'
    ? [raw]
    : Array.isArray(raw)
      ? raw.filter((item): item is string => typeof item === 'string')
      : [];

  const result: Record<string, string[]> = {};

  for (const line of messages) {
    const text = line.toLowerCase();
    if (text.includes('policynumber') || text.includes('policy number')) {
      result.policyNumber = [...(result.policyNumber ?? []), line];
    } else if (text.includes('type')) {
      result.type = [...(result.type ?? []), line];
    } else if (text.includes('premium')) {
      result.premiumAmount = [...(result.premiumAmount ?? []), line];
    } else if (text.includes('coverage')) {
      result.coverageAmount = [...(result.coverageAmount ?? []), line];
    } else if (text.includes('startdate') || text.includes('start date')) {
      result.startDate = [...(result.startDate ?? []), line];
    } else if (text.includes('enddate') || text.includes('end date')) {
      result.endDate = [...(result.endDate ?? []), line];
    } else if (text.includes('holder')) {
      result.holderId = [...(result.holderId ?? []), line];
    } else if (text.includes('note')) {
      result.notes = [...(result.notes ?? []), line];
    }
  }

  if (error.status === 409) {
    result.policyNumber = [...(result.policyNumber ?? []), error.message];
  }

  return result;
}

function getStatusKeyFromListQuery(queryKey: readonly unknown[]): string {
  return typeof queryKey[2] === 'string' ? queryKey[2] : 'ALL';
}

function listQueryMatchesStatus(queryKey: readonly unknown[], status: PolicyStatus): boolean {
  const statusKey = getStatusKeyFromListQuery(queryKey);
  return statusKey === 'ALL' || statusKey === status;
}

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

const PolicyList: React.FC = () => {
  const screens = Grid.useBreakpoint();
  const mobile = !screens.md;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { can } = useAuth();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<PolicyStatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState<PolicyTypeFilter>('ALL');
  const [startFrom, setStartFrom] = useState('');
  const [endTo, setEndTo] = useState('');

  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [formOpen, setFormOpen] = useState(false);
  const [formBusy, setFormBusy] = useState(false);
  const [formInitialValues, setFormInitialValues] = useState<Partial<PolicyFormValues>>({});
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [pendingDeletePolicy, setPendingDeletePolicy] = useState<Policy | null>(null);

  const statusQuery = statusFilter === 'ALL' ? undefined : statusFilter;
  const policiesKey = ['policies', 'list', statusFilter] as const;

  const policiesQuery = useQuery({
    queryKey: policiesKey,
    queryFn: () => fetchPolicies(statusQuery),
  });

  const usersQuery = useQuery({
    queryKey: ['users', 'holders'],
    queryFn: fetchUsers,
  });

  const detailQuery = useQuery({
    queryKey: ['policies', 'detail', selectedPolicyId],
    queryFn: () => fetchPolicyById(selectedPolicyId!),
    enabled: Boolean(selectedPolicyId),
  });

  useEffect(() => {
    const error = policiesQuery.error;
    if (!(error instanceof ApiError) || error.status !== 401) return;
    message.error('Session expired. Please sign in again.');
    navigate('/login');
  }, [navigate, policiesQuery.error]);

  const createMutation = useMutation({
    mutationFn: (payload: CreatePolicyPayload) => createPolicy(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: ['policies', 'list'] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['policies', 'list'] });
      const tempId = `temp-${Date.now()}`;
      const now = new Date().toISOString();
      const holder = usersQuery.data?.find((user) => user.id === payload.holderId);

      const optimistic: Policy = {
        id: tempId,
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
        if (!listQueryMatchesStatus(cacheKey, optimistic.status)) return;
        queryClient.setQueryData<Policy[]>(cacheKey, [optimistic, ...current]);
      });

      return { previousLists, tempId };
    },
    onError: (error, _payload, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, data]) => {
        queryClient.setQueryData(cacheKey, data);
      });

      setFormError(normalizeErrorMessage(error, 'Unable to create policy'));
      setFieldErrors(extractPolicyFieldErrors(error));
    },
    onSuccess: (created, _payload, context) => {
      const listCaches = queryClient.getQueriesData<Policy[]>({ queryKey: ['policies', 'list'] });
      listCaches.forEach(([cacheKey, current]) => {
        if (!current) return;

        const replaced = current.map((policy) => (policy.id === context?.tempId ? created : policy));
        const alreadyExists = replaced.some((policy) => policy.id === created.id);
        const statusKey = getStatusKeyFromListQuery(cacheKey);

        if (!alreadyExists && (statusKey === 'ALL' || statusKey === created.status)) {
          queryClient.setQueryData(cacheKey, [created, ...replaced]);
          return;
        }

        queryClient.setQueryData(cacheKey, replaced);
      });

      queryClient.setQueryData(['policies', 'detail', created.id], created);
      message.success('Policy created successfully');
      setFormOpen(false);
      setFormError(null);
      setFieldErrors({});
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ['policies', 'list'], refetchType: 'inactive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ policyId, payload }: { policyId: string; payload: UpdatePolicyPayload }) => updatePolicy(policyId, payload),
    onMutate: async ({ policyId, payload }) => {
      await queryClient.cancelQueries({ queryKey: ['policies', 'list'] });
      await queryClient.cancelQueries({ queryKey: ['policies', 'detail', policyId] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['policies', 'list'] });
      const previousDetail = queryClient.getQueryData<Policy>(['policies', 'detail', policyId]);

      previousLists.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData<Policy[]>(
          cacheKey,
          current.map((policy) => (policy.id === policyId ? { ...policy, ...payload } : policy)),
        );
      });

      if (previousDetail) {
        queryClient.setQueryData<Policy>(['policies', 'detail', policyId], { ...previousDetail, ...payload });
      }

      return { previousLists, previousDetail };
    },
    onError: (error, variables, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, data]) => {
        queryClient.setQueryData(cacheKey, data);
      });

      if (context?.previousDetail) {
        queryClient.setQueryData(['policies', 'detail', variables.policyId], context.previousDetail);
      }

      setFormError(normalizeErrorMessage(error, 'Unable to update policy'));
      setFieldErrors(extractPolicyFieldErrors(error));
    },
    onSuccess: (updated) => {
      const listCaches = queryClient.getQueriesData<Policy[]>({ queryKey: ['policies', 'list'] });
      listCaches.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData(cacheKey, current.map((policy) => (policy.id === updated.id ? updated : policy)));
      });

      queryClient.setQueryData(['policies', 'detail', updated.id], updated);
      message.success('Policy updated successfully');
      setFormOpen(false);
      setFormError(null);
      setFieldErrors({});
    },
    onSettled: async (_data, _error, variables) => {
      await queryClient.invalidateQueries({ queryKey: ['policies', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['policies', 'detail', variables.policyId], refetchType: 'inactive' });
    },
  });

  const softDeleteMutation = useMutation({
    mutationFn: (policyId: string) => updatePolicy(policyId, { status: 'CANCELLED' }),
    onMutate: async (policyId) => {
      await queryClient.cancelQueries({ queryKey: ['policies', 'list'] });
      await queryClient.cancelQueries({ queryKey: ['policies', 'detail', policyId] });

      const previousLists = queryClient.getQueriesData<Policy[]>({ queryKey: ['policies', 'list'] });
      const previousDetail = queryClient.getQueryData<Policy>(['policies', 'detail', policyId]);

      previousLists.forEach(([cacheKey, current]) => {
        if (!current) return;
        queryClient.setQueryData(cacheKey, current.filter((policy) => policy.id !== policyId));
      });

      if (previousDetail) {
        queryClient.setQueryData(['policies', 'detail', policyId], { ...previousDetail, status: 'CANCELLED' });
      }

      return { previousLists, previousDetail };
    },
    onError: (error, policyId, context) => {
      (context?.previousLists ?? []).forEach(([cacheKey, data]) => {
        queryClient.setQueryData(cacheKey, data);
      });

      if (context?.previousDetail) {
        queryClient.setQueryData(['policies', 'detail', policyId], context.previousDetail);
      }

      message.error(normalizeErrorMessage(error, 'Unable to delete policy'));
    },
    onSuccess: () => {
      setPendingDeletePolicy(null);
      message.success('Policy soft deleted (status set to CANCELLED)');
    },
    onSettled: async (_data, _error, policyId) => {
      await queryClient.invalidateQueries({ queryKey: ['policies', 'list'], refetchType: 'inactive' });
      await queryClient.invalidateQueries({ queryKey: ['policies', 'detail', policyId], refetchType: 'inactive' });
    },
  });

  const listData = useMemo(() => policiesQuery.data ?? [], [policiesQuery.data]);
  const selectedPolicy = useMemo(() => {
    if (!selectedPolicyId) return null;
    return detailQuery.data ?? listData.find((policy) => policy.id === selectedPolicyId) ?? null;
  }, [detailQuery.data, listData, selectedPolicyId]);

  const filteredPolicies = useMemo(() => {
    const term = search.trim().toLowerCase();

    return listData
      .filter((policy) => {
        if (!term) return true;
        const holderName = `${policy.holder?.firstName ?? ''} ${policy.holder?.lastName ?? ''}`.trim().toLowerCase();
        const holderEmail = (policy.holder?.email ?? '').toLowerCase();
        return policy.policyNumber.toLowerCase().includes(term)
          || holderName.includes(term)
          || holderEmail.includes(term);
      })
      .filter((policy) => typeFilter === 'ALL' || policy.type === typeFilter)
      .filter((policy) => {
        if (!startFrom) return true;
        return new Date(policy.startDate).getTime() >= new Date(startFrom).getTime();
      })
      .filter((policy) => {
        if (!endTo) return true;
        return new Date(policy.endDate).getTime() <= new Date(endTo).getTime();
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [listData, search, typeFilter, startFrom, endTo]);

  const queryError = policiesQuery.error instanceof ApiError ? policiesQuery.error : null;

  const openCreate = () => {
    setFormMode('create');
    setEditingPolicy(null);
    setFormInitialValues({
      type: 'AUTO',
      premiumAmount: 0,
      coverageAmount: 0,
      startDate: '',
      endDate: '',
      holderId: '',
      notes: '',
    });
    setFormError(null);
    setFieldErrors({});
    setFormOpen(true);
  };

  const openEdit = async (policy: Policy) => {
    setFormBusy(true);
    setFormMode('edit');
    setFormError(null);
    setFieldErrors({});

    try {
      const detail = await queryClient.fetchQuery({
        queryKey: ['policies', 'detail', policy.id],
        queryFn: () => fetchPolicyById(policy.id),
        staleTime: 30_000,
      });
      setEditingPolicy(detail);
      setFormInitialValues(normalizePolicyFormValues(detail));
      setFormOpen(true);
    } catch (error) {
      const apiError = error instanceof ApiError ? error : null;
      if (apiError?.status === 404) {
        message.error('Policy not found');
      } else if (apiError?.status === 401) {
        message.error('Session expired. Please sign in again.');
        navigate('/login');
      } else {
        message.error(normalizeErrorMessage(error, 'Unable to load policy detail'));
      }
    } finally {
      setFormBusy(false);
    }
  };

  const openView = (policy: Policy) => {
    setSelectedPolicyId(policy.id);
    setDetailOpen(true);
  };

  const closeDetail = () => {
    setDetailOpen(false);
    setSelectedPolicyId(null);
  };

  const openEditFromDetail = async () => {
    if (!selectedPolicy) return;
    setDetailOpen(false);
    await openEdit(selectedPolicy);
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setStartFrom('');
    setEndTo('');
  };

  const submitPolicyForm = async (values: PolicyFormValues) => {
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

    const original = normalizePolicyFormValues(editingPolicy);
    const payload: UpdatePolicyPayload = {};

    if (values.policyNumber.trim() !== original.policyNumber) payload.policyNumber = values.policyNumber.trim();
    if (values.type !== original.type) payload.type = values.type;
    if (values.status && values.status !== original.status) payload.status = values.status;
    if (Number(values.premiumAmount) !== Number(original.premiumAmount)) payload.premiumAmount = Number(values.premiumAmount);
    if (Number(values.coverageAmount) !== Number(original.coverageAmount)) payload.coverageAmount = Number(values.coverageAmount);
    if (values.startDate !== original.startDate) payload.startDate = values.startDate;
    if (values.endDate !== original.endDate) payload.endDate = values.endDate;
    if (values.holderId !== original.holderId) payload.holderId = values.holderId;

    const originalNotes = (original.notes ?? '').trim();
    const nextNotes = (values.notes ?? '').trim();
    if (originalNotes !== nextNotes) payload.notes = nextNotes || undefined;

    if (Object.keys(payload).length === 0) {
      message.info('No changes to save');
      return;
    }

    updateMutation.mutate({ policyId: editingPolicy.id, payload });
  };

  const detailError = detailQuery.error instanceof ApiError ? detailQuery.error : null;
  const detailHolderName = selectedPolicy
    ? `${selectedPolicy.holder?.firstName ?? ''} ${selectedPolicy.holder?.lastName ?? ''}`.trim() || 'Unknown Holder'
    : 'Unknown Holder';

  const detailBody = (
    <>
      {detailQuery.isLoading && <Skeleton active paragraph={{ rows: 8 }} />}

      {!detailQuery.isLoading && detailError?.status === 404 && (
        <Result
          status="404"
          title="Policy not found"
          subTitle="This policy record does not exist or has been removed."
        />
      )}

      {!detailQuery.isLoading && detailError && detailError.status !== 404 && (
        <Alert
          type="error"
          showIcon
          message="Unable to load policy"
          description={normalizeErrorMessage(detailError, 'Unknown error')}
        />
      )}

      {!detailQuery.isLoading && !detailError && selectedPolicy && (
        <div className="section-card" style={{ padding: 16 }}>
          <div className="policies-detail-grid">
            <Descriptions column={1} size="small" title="Policy">
              <Descriptions.Item label="Policy Number">{selectedPolicy.policyNumber}</Descriptions.Item>
              <Descriptions.Item label="Type">{selectedPolicy.type}</Descriptions.Item>
              <Descriptions.Item label="Status"><PolicyStatusBadge status={selectedPolicy.status} /></Descriptions.Item>
              <Descriptions.Item label="Premium">{toMoney(selectedPolicy.premiumAmount)}</Descriptions.Item>
              <Descriptions.Item label="Coverage">{toMoney(selectedPolicy.coverageAmount)}</Descriptions.Item>
              <Descriptions.Item label="Start Date">{toDate(selectedPolicy.startDate)}</Descriptions.Item>
              <Descriptions.Item label="End Date">{toDate(selectedPolicy.endDate)}</Descriptions.Item>
            </Descriptions>

            <Descriptions column={1} size="small" title="Holder">
              <Descriptions.Item label="Name">{detailHolderName}</Descriptions.Item>
              <Descriptions.Item label="Email">{selectedPolicy.holder?.email ?? 'N/A'}</Descriptions.Item>
              <Descriptions.Item label="Holder ID">{selectedPolicy.holderId}</Descriptions.Item>
              <Descriptions.Item label="Created">{toDate(selectedPolicy.createdAt)}</Descriptions.Item>
              <Descriptions.Item label="Updated">{toDate(selectedPolicy.updatedAt)}</Descriptions.Item>
            </Descriptions>
          </div>

          <div style={{ marginTop: 10 }}>
            <Typography.Title level={5} style={{ marginBottom: 6 }}>Notes</Typography.Title>
            <Typography.Text>{selectedPolicy.notes || 'No notes available'}</Typography.Text>
          </div>
        </div>
      )}
    </>
  );

  if (queryError?.status === 403) {
    return (
      <InlineForbidden
        title="Policies access denied"
        subtitle="You do not have permission to read policy records."
      />
    );
  }

  return (
    <div className="policies-page">
      <div className="page-header-row">
        <div>
          <div className="page-title">Policies</div>
          <div className="page-subtitle">Policy lifecycle, holder coverage, and status management</div>
        </div>
        <ProtectedAction resource="POLICIES" action="CREATE" mode="disable">
          <Button type="primary" icon={<PlusOutlined />} style={{ minHeight: 44 }} onClick={openCreate}>
            New Policy
          </Button>
        </ProtectedAction>
      </div>

      {queryError && queryError.status !== 403 && (
        <Alert
          type="error"
          showIcon
          message="Could not load policies"
          description={normalizeErrorMessage(queryError, 'Unknown error')}
        />
      )}

      <div className="table-card">
        <div className="policies-toolbar">
          <PoliciesFilters
            mobile={mobile}
            search={search}
            status={statusFilter}
            type={typeFilter}
            startFrom={startFrom}
            endTo={endTo}
            onSearchChange={setSearch}
            onStatusChange={setStatusFilter}
            onTypeChange={setTypeFilter}
            onStartFromChange={setStartFrom}
            onEndToChange={setEndTo}
            onReset={resetFilters}
          />
        </div>

        {policiesQuery.isLoading ? (
          <div style={{ padding: 16 }}>
            <Skeleton active paragraph={{ rows: mobile ? 5 : 9 }} />
          </div>
        ) : filteredPolicies.length === 0 ? (
          <div style={{ padding: '34px 14px' }}>
            <Empty description={listData.length === 0 ? 'No policies available yet' : 'No policies match selected filters'} />
          </div>
        ) : (
          <PoliciesTable
            policies={filteredPolicies}
            loading={policiesQuery.isFetching}
            mobile={mobile}
            canUpdate={can('POLICIES', 'UPDATE')}
            canDelete={can('POLICIES', 'DELETE')}
            onView={openView}
            onEdit={openEdit}
            onDelete={setPendingDeletePolicy}
          />
        )}
      </div>

      <DeletePolicyDialog
        open={Boolean(pendingDeletePolicy)}
        loading={softDeleteMutation.isPending}
        policyNumber={pendingDeletePolicy?.policyNumber}
        onCancel={() => setPendingDeletePolicy(null)}
        onConfirm={() => {
          if (!pendingDeletePolicy) return;
          softDeleteMutation.mutate(pendingDeletePolicy.id);
        }}
      />

      {mobile ? (
        <Drawer
          title={selectedPolicy ? selectedPolicy.policyNumber : 'Policy Details'}
          open={detailOpen}
          placement="right"
          width="100%"
          onClose={closeDetail}
          destroyOnHidden
          extra={(
            <ProtectedAction resource="POLICIES" action="UPDATE" mode="hide">
              <Button onClick={() => { void openEditFromDetail(); }} disabled={!selectedPolicy || detailQuery.isLoading}>
                Edit
              </Button>
            </ProtectedAction>
          )}
        >
          {detailBody}
        </Drawer>
      ) : (
        <Modal
          title={selectedPolicy ? selectedPolicy.policyNumber : 'Policy Details'}
          open={detailOpen}
          footer={null}
          width={860}
          onCancel={closeDetail}
          destroyOnHidden
        >
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <div>
              <div className="page-subtitle">Policy detail and lifecycle status</div>
            </div>
            <ProtectedAction resource="POLICIES" action="UPDATE" mode="hide">
              <Button onClick={() => { void openEditFromDetail(); }} disabled={!selectedPolicy || detailQuery.isLoading}>
                Edit Policy
              </Button>
            </ProtectedAction>
            {detailBody}
          </Space>
        </Modal>
      )}

      {mobile ? (
        <Drawer
          title={formMode === 'create' ? 'Create Policy' : 'Edit Policy'}
          open={formOpen}
          placement="right"
          width="100%"
          onClose={() => {
            if (createMutation.isPending || updateMutation.isPending || formBusy) return;
            setFormOpen(false);
          }}
          destroyOnHidden
        >
          <PolicyForm
            mode={formMode}
            mobile
            loading={createMutation.isPending || updateMutation.isPending || formBusy}
            users={usersQuery.data ?? []}
            initialValues={formInitialValues}
            error={formError}
            fieldErrors={fieldErrors}
            onCancel={() => setFormOpen(false)}
            onSubmit={submitPolicyForm}
          />
        </Drawer>
      ) : (
        <Modal
          title={formMode === 'create' ? 'Create Policy' : 'Edit Policy'}
          open={formOpen}
          footer={null}
          width={780}
          onCancel={() => {
            if (createMutation.isPending || updateMutation.isPending || formBusy) return;
            setFormOpen(false);
          }}
          destroyOnHidden
        >
          <PolicyForm
            mode={formMode}
            mobile={false}
            loading={createMutation.isPending || updateMutation.isPending || formBusy}
            users={usersQuery.data ?? []}
            initialValues={formInitialValues}
            error={formError}
            fieldErrors={fieldErrors}
            onCancel={() => setFormOpen(false)}
            onSubmit={submitPolicyForm}
          />
        </Modal>
      )}
    </div>
  );
};

export default PolicyList;
