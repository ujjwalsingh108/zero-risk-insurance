import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { message } from 'antd';
import { fetchUsers } from '../../api';
import { ApiError } from '../../api/client';
import {
  bootstrapPermissions,
  fetchEffectiveUserPermissions,
  fetchPermissionCatalog,
  fetchRolePermissions,
  fetchUserPermissionOverrides,
  grantRolePermission,
  grantUserPermissionOverride,
  revokeRolePermission,
  revokeUserPermissionOverride,
} from '../../api/permissions';
import type {
  Action,
  EffectivePermissionItem,
  Permission,
  Resource,
  Role,
  RolePermission,
  User,
  UserPermissionOverride,
} from '../../api/types';

interface PermissionsPageCache {
  catalog?: Permission[];
  users?: User[];
  roles: Partial<Record<Role, RolePermission[]>>;
  userOverrides: Record<string, UserPermissionOverride[] | undefined>;
  userEffective: Record<string, EffectivePermissionItem[] | undefined>;
}

interface LoadOptions {
  force?: boolean;
  silent?: boolean;
}

interface GrantRoleInput {
  role: Role;
  resource: Resource;
  action: Action;
}

interface GrantUserInput {
  userId: string;
  resource: Resource;
  action: Action;
  granted: boolean;
  expiresAt?: string;
}

export interface PermissionsAdminData {
  catalog: Permission[];
  rolePermissions: RolePermission[];
  users: User[];
  selectedUser?: User;
  selectedUserId?: string;
  setSelectedUserId: (value: string) => void;
  roleFilter: Role;
  setRoleFilter: (value: Role) => void;
  userOverrides: UserPermissionOverride[];
  effective: EffectivePermissionItem[];
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  runBootstrap: (bootstrapKey: string) => Promise<boolean>;
  grantRole: (values: GrantRoleInput) => Promise<boolean>;
  revokeRole: (permissionId: string) => Promise<boolean>;
  grantUser: (values: GrantUserInput) => Promise<boolean>;
  revokeUser: (permissionId: string) => Promise<boolean>;
}

export function usePermissionsAdminData(): PermissionsAdminData {
  const [catalog, setCatalog] = useState<Permission[]>([]);
  const [roleFilter, setRoleFilter] = useState<Role>('ADMIN');
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>();
  const [userOverrides, setUserOverrides] = useState<UserPermissionOverride[]>([]);
  const [effective, setEffective] = useState<EffectivePermissionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedUserIdRef = useRef<string | undefined>(undefined);
  const cacheRef = useRef<PermissionsPageCache>({
    roles: {},
    userOverrides: {},
    userEffective: {},
  });

  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  const selectedUser = useMemo(
    () => users.find((item) => item.id === selectedUserId),
    [users, selectedUserId],
  );

  const safeCall = useCallback(async <T,>(fn: () => Promise<T>, unauthorizedText: string): Promise<T | null> => {
    try {
      return await fn();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        message.warning(unauthorizedText);
        return null;
      }
      throw err;
    }
  }, []);

  const updateRoleState = useCallback((role: Role, next: RolePermission[]) => {
    cacheRef.current.roles[role] = next;
    if (role === roleFilter) {
      setRolePermissions(next);
    }
  }, [roleFilter]);

  const updateUserOverridesState = useCallback((userId: string, next: UserPermissionOverride[]) => {
    cacheRef.current.userOverrides[userId] = next;
    if (selectedUserIdRef.current === userId) {
      setUserOverrides(next);
    }
  }, []);

  const updateUserEffectiveState = useCallback((userId: string, next: EffectivePermissionItem[]) => {
    cacheRef.current.userEffective[userId] = next;
    if (selectedUserIdRef.current === userId) {
      setEffective(next);
    }
  }, []);

  const invalidateUserCache = useCallback((userId: string) => {
    cacheRef.current.userOverrides[userId] = undefined;
    cacheRef.current.userEffective[userId] = undefined;
  }, []);

  const invalidateAllEffectiveCache = useCallback(() => {
    cacheRef.current.userEffective = {};
  }, []);

  const loadBase = useCallback(async (options: LoadOptions = {}) => {
    const { force = false, silent = false } = options;

    if (!silent) setLoading(true);
    setError(null);

    try {
      const cachedCatalog = cacheRef.current.catalog;
      const cachedUsers = cacheRef.current.users;
      const cachedRoleData = cacheRef.current.roles[roleFilter];

      const catalogPromise = !force && cachedCatalog
        ? Promise.resolve(cachedCatalog)
        : safeCall(() => fetchPermissionCatalog(), 'Permission catalog is not accessible for your role');

      const usersPromise = !force && cachedUsers
        ? Promise.resolve(cachedUsers)
        : fetchUsers();

      const rolePromise = !force && cachedRoleData
        ? Promise.resolve(cachedRoleData)
        : safeCall(() => fetchRolePermissions(roleFilter), 'Role permissions are not accessible for your role');

      const [catalogData, usersData, roleData] = await Promise.all([catalogPromise, usersPromise, rolePromise]);

      const nextCatalog = catalogData ?? [];
      const nextUsers = usersData ?? [];
      const nextRolePermissions = roleData ?? [];

      cacheRef.current.catalog = nextCatalog;
      cacheRef.current.users = nextUsers;
      cacheRef.current.roles[roleFilter] = nextRolePermissions;

      setCatalog(nextCatalog);
      setUsers(nextUsers);
      setRolePermissions(nextRolePermissions);
      setSelectedUserId((prev) => prev ?? nextUsers[0]?.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load permissions dashboard');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [roleFilter, safeCall]);

  const loadUserData = useCallback(async (userId: string, options: LoadOptions = {}) => {
    const { force = false, silent = false } = options;

    if (!silent) setLoading(true);

    try {
      const cachedOverrides = cacheRef.current.userOverrides[userId];
      const cachedEffective = cacheRef.current.userEffective[userId];

      const overridesPromise = !force && cachedOverrides
        ? Promise.resolve(cachedOverrides)
        : safeCall(() => fetchUserPermissionOverrides(userId), 'User overrides are not accessible for your role');

      const effectivePromise = !force && cachedEffective
        ? Promise.resolve({ effectivePermissions: cachedEffective })
        : safeCall(() => fetchEffectiveUserPermissions(userId), 'Effective permissions are not accessible for your role');

      const [overridesData, effectiveData] = await Promise.all([overridesPromise, effectivePromise]);

      const nextOverrides = overridesData ?? [];
      const nextEffective = effectiveData?.effectivePermissions ?? [];

      cacheRef.current.userOverrides[userId] = nextOverrides;
      cacheRef.current.userEffective[userId] = nextEffective;

      if (selectedUserIdRef.current === userId) {
        setUserOverrides(nextOverrides);
        setEffective(nextEffective);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load user permission data');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [safeCall]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBase();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadBase]);

  useEffect(() => {
    if (!selectedUserId) return;

    const timer = window.setTimeout(() => {
      void loadUserData(selectedUserId);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [selectedUserId, loadUserData]);

  const refreshAll = useCallback(async () => {
    cacheRef.current.catalog = undefined;
    cacheRef.current.users = undefined;
    cacheRef.current.roles[roleFilter] = undefined;

    const currentUserId = selectedUserIdRef.current;
    if (currentUserId) invalidateUserCache(currentUserId);

    await loadBase({ force: true });

    if (currentUserId) {
      void loadUserData(currentUserId, { force: true, silent: true });
    }
  }, [invalidateUserCache, loadBase, loadUserData, roleFilter]);

  const runBootstrap = useCallback(async (bootstrapKey: string): Promise<boolean> => {
    const trimmedKey = bootstrapKey.trim();
    if (!trimmedKey) {
      message.error('Bootstrap key is required');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await bootstrapPermissions(trimmedKey);

      cacheRef.current.catalog = undefined;
      cacheRef.current.roles = {};
      cacheRef.current.userEffective = {};

      message.success(`${result.message} (${result.grantedCount} grants upserted)`);
      await loadBase({ force: true, silent: true });

      const currentUserId = selectedUserIdRef.current;
      if (currentUserId) {
        await loadUserData(currentUserId, { force: true, silent: true });
      }

      return true;
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Unable to run RBAC bootstrap');
      return false;
    } finally {
      setLoading(false);
    }
  }, [loadBase, loadUserData]);

  const grantRole = useCallback(async (values: GrantRoleInput): Promise<boolean> => {
    const permission = catalog.find((item) => item.resource === values.resource && item.action === values.action);
    if (!permission) {
      message.error('Permission catalog is not loaded yet. Please refresh and try again.');
      return false;
    }

    const previous = roleFilter === values.role ? rolePermissions : (cacheRef.current.roles[values.role] ?? []);
    const optimisticId = `optimistic-role-${Date.now()}`;
    const optimisticItem: RolePermission = {
      id: optimisticId,
      role: values.role,
      permissionId: permission.id,
      grantedById: null,
      grantedAt: new Date().toISOString(),
      permission,
      grantedBy: null,
    };

    const withoutSame = previous.filter((item) => item.permissionId !== permission.id);
    updateRoleState(values.role, [optimisticItem, ...withoutSame]);

    try {
      const saved = await grantRolePermission(values);
      const withSaved = [saved, ...withoutSame.filter((item) => item.permissionId !== saved.permissionId)];
      updateRoleState(values.role, withSaved);
      invalidateAllEffectiveCache();
      message.success('Role permission upserted');
      void loadBase({ force: true, silent: true });
      const currentUserId = selectedUserIdRef.current;
      if (currentUserId) {
        void loadUserData(currentUserId, { force: true, silent: true });
      }
      return true;
    } catch (err) {
      updateRoleState(values.role, previous);
      message.error(err instanceof Error ? err.message : 'Unable to grant role permission');
      return false;
    }
  }, [catalog, invalidateAllEffectiveCache, loadBase, loadUserData, roleFilter, rolePermissions, updateRoleState]);

  const revokeRole = useCallback(async (permissionId: string): Promise<boolean> => {
    const previous = rolePermissions;
    const next = previous.filter((item) => item.permissionId !== permissionId);
    updateRoleState(roleFilter, next);

    try {
      await revokeRolePermission({ role: roleFilter, permissionId });
      invalidateAllEffectiveCache();
      message.success('Role permission revoked');
      void loadBase({ force: true, silent: true });
      const currentUserId = selectedUserIdRef.current;
      if (currentUserId) {
        void loadUserData(currentUserId, { force: true, silent: true });
      }
      return true;
    } catch (err) {
      updateRoleState(roleFilter, previous);
      message.error(err instanceof Error ? err.message : 'Unable to revoke role permission');
      return false;
    }
  }, [invalidateAllEffectiveCache, loadBase, loadUserData, roleFilter, rolePermissions, updateRoleState]);

  const grantUser = useCallback(async (values: GrantUserInput): Promise<boolean> => {
    const permission = catalog.find((item) => item.resource === values.resource && item.action === values.action);
    if (!permission) {
      message.error('Permission catalog is not loaded yet. Please refresh and try again.');
      return false;
    }

    const previousOverrides = selectedUserIdRef.current === values.userId
      ? userOverrides
      : (cacheRef.current.userOverrides[values.userId] ?? []);
    const previousEffective = selectedUserIdRef.current === values.userId
      ? effective
      : (cacheRef.current.userEffective[values.userId] ?? []);

    const optimisticId = `optimistic-user-${Date.now()}`;
    const optimisticOverride: UserPermissionOverride = {
      id: optimisticId,
      userId: values.userId,
      permissionId: permission.id,
      granted: values.granted,
      grantedById: null,
      grantedAt: new Date().toISOString(),
      expiresAt: values.expiresAt || null,
      permission: {
        id: permission.id,
        resource: permission.resource,
        action: permission.action,
      },
    };

    const nextOverrides = [
      optimisticOverride,
      ...previousOverrides.filter((item) => item.permissionId !== permission.id),
    ];

    const nextEffective = [
      {
        resource: permission.resource,
        action: permission.action,
        granted: values.granted,
        source: 'user-override' as const,
      },
      ...previousEffective.filter(
        (item) => !(item.resource === permission.resource && item.action === permission.action),
      ),
    ];

    updateUserOverridesState(values.userId, nextOverrides);
    updateUserEffectiveState(values.userId, nextEffective);

    try {
      const saved = await grantUserPermissionOverride({
        userId: values.userId,
        resource: values.resource,
        action: values.action,
        granted: values.granted,
        expiresAt: values.expiresAt,
      });

      const withSaved = [
        saved,
        ...nextOverrides.filter((item) => item.permissionId !== saved.permissionId && item.id !== optimisticId),
      ];
      updateUserOverridesState(values.userId, withSaved);
      invalidateUserCache(values.userId);
      message.success('User override upserted');
      void loadUserData(values.userId, { force: true, silent: true });
      return true;
    } catch (err) {
      updateUserOverridesState(values.userId, previousOverrides);
      updateUserEffectiveState(values.userId, previousEffective);
      message.error(err instanceof Error ? err.message : 'Unable to grant user override');
      return false;
    }
  }, [catalog, effective, invalidateUserCache, loadUserData, updateUserEffectiveState, updateUserOverridesState, userOverrides]);

  const revokeUser = useCallback(async (permissionId: string): Promise<boolean> => {
    const currentUserId = selectedUserIdRef.current;
    if (!currentUserId) return false;

    const previousOverrides = userOverrides;
    const previousEffective = effective;
    const target = previousOverrides.find((item) => item.permissionId === permissionId);

    const nextOverrides = previousOverrides.filter((item) => item.permissionId !== permissionId);
    const nextEffective = target
      ? previousEffective.filter(
        (item) => !(item.source === 'user-override' && item.resource === target.permission.resource && item.action === target.permission.action),
      )
      : previousEffective;

    updateUserOverridesState(currentUserId, nextOverrides);
    updateUserEffectiveState(currentUserId, nextEffective);

    try {
      await revokeUserPermissionOverride({ userId: currentUserId, permissionId });
      invalidateUserCache(currentUserId);
      message.success('User override removed');
      void loadUserData(currentUserId, { force: true, silent: true });
      return true;
    } catch (err) {
      updateUserOverridesState(currentUserId, previousOverrides);
      updateUserEffectiveState(currentUserId, previousEffective);
      message.error(err instanceof Error ? err.message : 'Unable to revoke user override');
      return false;
    }
  }, [effective, invalidateUserCache, loadUserData, updateUserEffectiveState, updateUserOverridesState, userOverrides]);

  return {
    catalog,
    rolePermissions,
    users,
    selectedUser,
    selectedUserId,
    setSelectedUserId,
    roleFilter,
    setRoleFilter,
    userOverrides,
    effective,
    loading,
    error,
    refreshAll,
    runBootstrap,
    grantRole,
    revokeRole,
    grantUser,
    revokeUser,
  };
}
