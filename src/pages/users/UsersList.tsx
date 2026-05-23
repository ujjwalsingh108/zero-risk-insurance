import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Button,
  Empty,
  Grid,
  Input,
  Select,
  Skeleton,
  Space,
  message,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import {
  ApiError,
  createUser,
  deactivateUser,
  fetchUsers,
  restoreUser,
  updateUser,
} from '../../api';
import type { CreateUserPayload, UpdateUserPayload, User, UserRole } from '../../api/types';
import ProtectedAction from '../../auth/ProtectedAction';
import { InlineForbidden } from '../../auth/ProtectedRoute';
import ConfirmDialog from '../../components/users/ConfirmDialog';
import UserCards from '../../components/users/UserCards';
import UserForm, { type UserFormMode } from '../../components/users/UserForm';
import UserTable from '../../components/users/UserTable';
import './users.css';

type UserStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

const USERS_QUERY_KEY = ['users'];
const roleOptions: Array<{ label: string; value: UserRole | 'ALL' }> = [
  { label: 'All roles', value: 'ALL' },
  { label: 'Admin', value: 'ADMIN' },
  { label: 'Agent', value: 'AGENT' },
  { label: 'Customer', value: 'CUSTOMER' },
];

function getErrorText(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return fallback;
}

function normalizeMessageList(messageValue: unknown): string[] {
  if (typeof messageValue === 'string') return [messageValue];
  if (Array.isArray(messageValue)) {
    return messageValue.filter((item): item is string => typeof item === 'string');
  }
  return [];
}

function extractFieldErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError)) return {};
  const payload = error.payload as { message?: unknown } | undefined;
  const messages = normalizeMessageList(payload?.message);
  const result: Record<string, string[]> = {};

  for (const line of messages) {
    const lower = line.toLowerCase();
    if (lower.includes('email')) {
      result.email = [...(result.email ?? []), line];
    } else if (lower.includes('phone')) {
      result.phone = [...(result.phone ?? []), line];
    } else if (lower.includes('password')) {
      result.password = [...(result.password ?? []), line];
    } else if (lower.includes('firstname') || lower.includes('first name')) {
      result.firstName = [...(result.firstName ?? []), line];
    } else if (lower.includes('lastname') || lower.includes('last name')) {
      result.lastName = [...(result.lastName ?? []), line];
    } else if (lower.includes('role')) {
      result.role = [...(result.role ?? []), line];
    }
  }

  if (error.status === 409) {
    const text = error.message.toLowerCase();
    if (text.includes('email')) result.email = [...(result.email ?? []), error.message];
    if (text.includes('phone')) result.phone = [...(result.phone ?? []), error.message];
  }

  return result;
}


interface PendingStatusAction {
  user: User;
  activate: boolean;
}

const UsersList: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();

  const isMobile = !screens.md;

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<UserFormMode>('create');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formFieldErrors, setFormFieldErrors] = useState<Record<string, string[]>>({});
  const [actionUserId, setActionUserId] = useState<string | null>(null);

  const [pendingStatusAction, setPendingStatusAction] = useState<PendingStatusAction | null>(null);

  const usersQuery = useQuery({
    queryKey: USERS_QUERY_KEY,
    queryFn: fetchUsers,
  });

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const createUserMutation = useMutation({
    mutationFn: (payload: CreateUserPayload) => createUser(payload),
    onMutate: async (payload) => {
      const tempId = `temp-${Date.now()}`;
      const previousUsers = queryClient.getQueryData<User[]>(USERS_QUERY_KEY) ?? [];

      const optimisticUser: User = {
        id: tempId,
        email: payload.email,
        phone: payload.phone ?? null,
        firstName: payload.firstName,
        lastName: payload.lastName,
        role: payload.role ?? 'CUSTOMER',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      queryClient.setQueryData<User[]>(USERS_QUERY_KEY, [optimisticUser, ...previousUsers]);

      return { previousUsers, tempId };
    },
    onSuccess: (createdUser, _variables, context) => {
      queryClient.setQueryData<User[]>(USERS_QUERY_KEY, (current = []) => current.map((user) => (
        user.id === context?.tempId ? createdUser : user
      )));

      message.success('User created successfully');
      setFormOpen(false);
      setFormError(null);
      setFormFieldErrors({});
    },
    onError: (error, _variables, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(USERS_QUERY_KEY, context.previousUsers);
      }

      const errorText = getErrorText(error, 'Unable to create user');
      setFormError(errorText);
      setFormFieldErrors(extractFieldErrors(error));

      if (error instanceof ApiError && error.status === 401) {
        message.error('Session expired. Please sign in again.');
        navigate('/login');
      }
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY, refetchType: 'inactive' });
    },
  });

  const editUserMutation = useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: UpdateUserPayload }) => updateUser(userId, payload),
    onMutate: async ({ userId, payload }) => {
      setActionUserId(userId);
      await queryClient.cancelQueries({ queryKey: USERS_QUERY_KEY });

      const previousUsers = queryClient.getQueryData<User[]>(USERS_QUERY_KEY);
      if (previousUsers) {
        queryClient.setQueryData<User[]>(
          USERS_QUERY_KEY,
          previousUsers.map((user) => (user.id === userId ? { ...user, ...payload } : user)),
        );
      }

      return { previousUsers };
    },
    onError: (error, _variables, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(USERS_QUERY_KEY, context.previousUsers);
      }

      const errorText = getErrorText(error, 'Unable to update user');
      setFormError(errorText);
      setFormFieldErrors(extractFieldErrors(error));

      if (error instanceof ApiError && error.status === 401) {
        message.error('Session expired. Please sign in again.');
        navigate('/login');
      }
    },
    onSuccess: () => {
      message.success('User updated successfully');
      setFormOpen(false);
      setFormError(null);
      setFormFieldErrors({});
    },
    onSettled: async () => {
      setActionUserId(null);
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ userId, activate }: { userId: string; activate: boolean }) => (
      activate ? restoreUser(userId) : deactivateUser(userId)
    ),
    onMutate: async ({ userId, activate }) => {
      setActionUserId(userId);
      await queryClient.cancelQueries({ queryKey: USERS_QUERY_KEY });

      const previousUsers = queryClient.getQueryData<User[]>(USERS_QUERY_KEY);
      if (previousUsers) {
        queryClient.setQueryData<User[]>(
          USERS_QUERY_KEY,
          previousUsers.map((user) => (user.id === userId ? { ...user, isActive: activate } : user)),
        );
      }

      return { previousUsers };
    },
    onError: (error, _variables, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(USERS_QUERY_KEY, context.previousUsers);
      }

      message.error(getErrorText(error, 'Unable to update user status'));
      if (error instanceof ApiError && error.status === 401) {
        navigate('/login');
      }
    },
    onSuccess: (_data, variables) => {
      message.success(variables.activate ? 'User reactivated' : 'User deactivated');
      setPendingStatusAction(null);
    },
    onSettled: async () => {
      setActionUserId(null);
      await queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
    },
  });

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    return [...users]
      .filter((user) => {
        if (!term) return true;

        const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
        return fullName.includes(term) || user.email.toLowerCase().includes(term);
      })
      .filter((user) => roleFilter === 'ALL' || user.role === roleFilter)
      .filter((user) => {
        if (statusFilter === 'ALL') return true;
        return statusFilter === 'ACTIVE' ? user.isActive : !user.isActive;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [users, search, roleFilter, statusFilter]);

  const queryError = usersQuery.error instanceof ApiError ? usersQuery.error : null;
  const queryErrorText = usersQuery.error ? getErrorText(usersQuery.error, 'Unable to load users') : null;

  useEffect(() => {
    if (queryError?.status !== 401) return;
    message.error('Session expired. Please sign in again.');
    navigate('/login');
  }, [navigate, queryError]);

  const handleOpenCreate = () => {
    setFormMode('create');
    setEditingUser(null);
    setFormError(null);
    setFormFieldErrors({});
    setFormOpen(true);
  };

  const handleOpenEdit = (user: User) => {
    setFormMode('edit');
    setEditingUser(user);
    setFormError(null);
    setFormFieldErrors({});
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    if (createUserMutation.isPending || editUserMutation.isPending) return;
    setFormOpen(false);
  };

  const handleSubmitForm = (payload: CreateUserPayload | UpdateUserPayload) => {
    setFormError(null);
    setFormFieldErrors({});

    if (formMode === 'create') {
      createUserMutation.mutate(payload as CreateUserPayload);
      return;
    }

    if (!editingUser) return;
    editUserMutation.mutate({
      userId: editingUser.id,
      payload: payload as UpdateUserPayload,
    });
  };

  const handleNoChanges = () => {
    message.info('No changes to save');
  };

  const handleConfirmStatusChange = () => {
    if (!pendingStatusAction) return;
    statusMutation.mutate({
      userId: pendingStatusAction.user.id,
      activate: pendingStatusAction.activate,
    });
  };

  if (queryError?.status === 403) {
    return <InlineForbidden title="Users access denied" subtitle="You do not have permission to view user records." />;
  }

  return (
    <>
      <div className="users-page">
      <div className="page-header-row">
        <div>
          <div className="page-title">Users</div>
          <div className="page-subtitle">Admin-driven onboarding, updates, and account lifecycle controls</div>
        </div>
        <ProtectedAction resource="USERS" action="CREATE" mode="disable">
          <Button type="primary" icon={<PlusOutlined />} style={{ borderRadius: 8 }} onClick={handleOpenCreate}>
            New User
          </Button>
        </ProtectedAction>
      </div>

      {queryErrorText && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          message="Could not load users"
          description={queryErrorText}
        />
      )}

      <div className="table-card">
        <div className="users-toolbar">
          <Input.Search
            allowClear
            placeholder="Search by name or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="users-search"
          />

          <Space wrap size={10}>
            <Select
              value={roleFilter}
              options={roleOptions}
              onChange={(value) => setRoleFilter(value)}
              style={{ minWidth: 140 }}
            />
            <Select
              value={statusFilter}
              onChange={(value: UserStatusFilter) => setStatusFilter(value)}
              options={[
                { label: 'All statuses', value: 'ALL' },
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Inactive', value: 'INACTIVE' },
              ]}
              style={{ minWidth: 140 }}
            />
          </Space>
        </div>

        {usersQuery.isLoading ? (
          <div className="users-skeleton-wrap">
            {isMobile ? (
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Skeleton active paragraph={{ rows: 4 }} />
                <Skeleton active paragraph={{ rows: 4 }} />
              </Space>
            ) : (
              <Skeleton active paragraph={{ rows: 8 }} />
            )}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="users-empty-wrap">
            <Empty description={users.length === 0 ? 'No users available yet' : 'No users match selected filters'} />
          </div>
        ) : isMobile ? (
          <UserCards
            users={filteredUsers}
            actionUserId={actionUserId}
            onEdit={handleOpenEdit}
            onDeactivate={(user) => setPendingStatusAction({ user, activate: false })}
            onRestore={(user) => setPendingStatusAction({ user, activate: true })}
          />
        ) : (
          <UserTable
            users={filteredUsers}
            actionUserId={actionUserId}
            onEdit={handleOpenEdit}
            onDeactivate={(user) => setPendingStatusAction({ user, activate: false })}
            onRestore={(user) => setPendingStatusAction({ user, activate: true })}
          />
        )}
      </div>
      </div>

      <UserForm
        open={formOpen}
        mobile={isMobile}
        mode={formMode}
        initialUser={editingUser}
        formError={formError}
        fieldErrors={formFieldErrors}
        loading={createUserMutation.isPending || editUserMutation.isPending}
        onCancel={handleCloseForm}
        onSubmit={handleSubmitForm}
        onNoChanges={handleNoChanges}
      />

      <ConfirmDialog
        open={Boolean(pendingStatusAction)}
        title={pendingStatusAction?.activate ? 'Restore user?' : 'Deactivate user?'}
        message={pendingStatusAction?.activate
          ? 'This will reactivate the account and allow the user to sign in again.'
          : 'This will deactivate the account without deleting user history.'}
        confirmText={pendingStatusAction?.activate ? 'Restore user' : 'Deactivate user'}
        danger={!pendingStatusAction?.activate}
        confirmLoading={statusMutation.isPending}
        onCancel={() => {
          if (statusMutation.isPending) return;
          setPendingStatusAction(null);
        }}
        onConfirm={handleConfirmStatusChange}
      />
    </>
  );
};

export default UsersList;
