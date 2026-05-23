import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { message } from 'antd';
import { ApiError } from '../api/client';
import { fetchMe, login as loginApi, logout as logoutApi } from '../api/auth';
import { fetchCurrentUserEffectivePermissions } from '../api/permissions';
import type { Action, EffectivePermissionItem, Resource, User } from '../api/types';
import { getStoredSession, onStoredSessionChanged, setStoredSession } from './storage';
import {
  canFromLookup,
  canManageFromLookup,
  hasAnyFromLookup,
  type PermissionLookup,
  type PermissionRequirement,
  toLookupFromEffective,
} from './permissions';

interface AuthContextValue {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  permissionsSource: 'effective' | 'none';
  can: (resource: Resource, action: Action) => boolean;
  canManage: (resource: Resource) => boolean;
  hasAny: (list: PermissionRequirement[]) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  reloadPermissions: () => Promise<void>;
  effectivePermissions: EffectivePermissionItem[];
}

const emptyLookup: PermissionLookup = { allow: new Set(), deny: new Set() };

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function resolvePermissions(): Promise<{
  lookup: PermissionLookup;
  source: 'effective' | 'none';
  effectivePermissions: EffectivePermissionItem[];
}> {
  try {
    const effective = await fetchCurrentUserEffectivePermissions();
    return {
      lookup: toLookupFromEffective(effective.effectivePermissions),
      source: 'effective',
      effectivePermissions: effective.effectivePermissions,
    };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      return {
        lookup: emptyLookup,
        source: 'none',
        effectivePermissions: [],
      };
    }

    throw error;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [permissionsLookup, setPermissionsLookup] = useState<PermissionLookup>(emptyLookup);
  const [permissionsSource, setPermissionsSource] = useState<'effective' | 'none'>('none');
  const [effectivePermissions, setEffectivePermissions] = useState<EffectivePermissionItem[]>([]);

  const syncFromStorage = () => {
    const session = getStoredSession();
    if (!session) {
      setAccessToken(null);
      setRefreshToken(null);
      setUser(null);
      setPermissionsLookup(emptyLookup);
      setPermissionsSource('none');
      setEffectivePermissions([]);
      return null;
    }

    setAccessToken(session.accessToken);
    setRefreshToken(session.refreshToken);
    setUser(session.user);
    return session;
  };

  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      const session = syncFromStorage();
      if (!session) {
        setIsLoading(false);
        return;
      }

      try {
        const me = await fetchMe();
        const refreshedSession = {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          user: me,
          tokenType: 'Bearer' as const,
        };
        setStoredSession(refreshedSession);

        if (!cancelled) {
          setUser(me);
          const resolved = await resolvePermissions();
          if (cancelled) return;
          setPermissionsLookup(resolved.lookup);
          setPermissionsSource(resolved.source);
          setEffectivePermissions(resolved.effectivePermissions);
        }
      } catch {
        if (!cancelled) {
          syncFromStorage();
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return onStoredSessionChanged(() => {
      syncFromStorage();
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await loginApi(email, password);
    setAccessToken(response.accessToken);
    setRefreshToken(response.refreshToken);
    setUser(response.user);

    const resolved = await resolvePermissions();
    setPermissionsLookup(resolved.lookup);
    setPermissionsSource(resolved.source);
    setEffectivePermissions(resolved.effectivePermissions);
  }, []);

  const signOut = useCallback(async () => {
    await logoutApi();
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
    setPermissionsLookup(emptyLookup);
    setPermissionsSource('none');
    setEffectivePermissions([]);
  }, []);

  const reloadPermissions = useCallback(async () => {
    if (!user) return;

    try {
      const resolved = await resolvePermissions();
      setPermissionsLookup(resolved.lookup);
      setPermissionsSource(resolved.source);
      setEffectivePermissions(resolved.effectivePermissions);
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Unable to refresh permissions';
      message.error(text);
    }
  }, [user]);

  const value = useMemo<AuthContextValue>(() => ({
    accessToken,
    refreshToken,
    user,
    isAuthenticated: Boolean(accessToken && user),
    isLoading,
    permissionsSource,
    can: (resource, action) => canFromLookup(permissionsLookup, resource, action),
    canManage: (resource) => canManageFromLookup(permissionsLookup, resource),
    hasAny: (list) => hasAnyFromLookup(permissionsLookup, list),
    signIn,
    signOut,
    reloadPermissions,
    effectivePermissions,
  }), [
    accessToken,
    refreshToken,
    user,
    isLoading,
    permissionsLookup,
    permissionsSource,
    signIn,
    signOut,
    reloadPermissions,
    effectivePermissions,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}
