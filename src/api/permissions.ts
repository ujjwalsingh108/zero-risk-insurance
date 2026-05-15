import { apiRequest, makeQuery } from './client';
import type {
  Action,
  BootstrapPermissionsResponse,
  EffectivePermissionsResponse,
  Permission,
  Resource,
  Role,
  RolePermission,
  UserPermissionOverride,
} from './types';

export async function fetchPermissionCatalog(): Promise<Permission[]> {
  return apiRequest<Permission[]>('/permissions');
}

export async function fetchRolePermissions(role?: Role): Promise<RolePermission[]> {
  const query = makeQuery({ role });
  return apiRequest<RolePermission[]>(`/permissions/roles${query}`);
}

export async function grantRolePermission(payload: {
  role: Role;
  resource: Resource;
  action: Action;
}): Promise<RolePermission> {
  return apiRequest<RolePermission>(
    '/permissions/roles/grant',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function revokeRolePermission(payload: {
  role: Role;
  permissionId: string;
}): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    '/permissions/roles/revoke',
    {
      method: 'DELETE',
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchUserPermissionOverrides(userId: string): Promise<UserPermissionOverride[]> {
  return apiRequest<UserPermissionOverride[]>(`/permissions/users/${userId}`);
}

export async function fetchEffectiveUserPermissions(userId: string): Promise<EffectivePermissionsResponse> {
  return apiRequest<EffectivePermissionsResponse>(`/permissions/users/${userId}/effective`);
}

export async function fetchCurrentUserEffectivePermissions(): Promise<EffectivePermissionsResponse> {
  return apiRequest<EffectivePermissionsResponse>('/permissions/me/effective');
}

export async function bootstrapPermissions(bootstrapKey: string): Promise<BootstrapPermissionsResponse> {
  return apiRequest<BootstrapPermissionsResponse>(
    '/permissions/bootstrap',
    {
      method: 'POST',
      headers: {
        'x-rbac-bootstrap-key': bootstrapKey,
      },
    },
  );
}

export async function grantUserPermissionOverride(payload: {
  userId: string;
  resource: Resource;
  action: Action;
  granted: boolean;
  expiresAt?: string;
}): Promise<UserPermissionOverride> {
  return apiRequest<UserPermissionOverride>(
    '/permissions/users/grant',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function revokeUserPermissionOverride(payload: {
  userId: string;
  permissionId: string;
}): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(
    '/permissions/users/revoke',
    {
      method: 'DELETE',
      body: JSON.stringify(payload),
    },
  );
}
