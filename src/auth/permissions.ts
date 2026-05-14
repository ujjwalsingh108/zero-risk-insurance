import type { Action, EffectivePermissionItem, Resource, Role } from '../api/types';

export const RESOURCES = [
  'USERS',
  'CLIENTS',
  'CLIENT_KYC',
  'CLIENT_DOCUMENTS',
  'CLIENT_WORKFLOW',
  'CLIENT_RISK',
  'POLICIES',
  'RISK_FACTORS',
  'DOCUMENT_TYPES',
  'COUNTRY_CODES',
  'PERMISSIONS',
] as const;

export const ACTIONS = ['CREATE', 'READ', 'UPDATE', 'DELETE', 'MANAGE'] as const;

export interface PermissionLookup {
  allow: Set<string>;
  deny: Set<string>;
}

export interface PermissionRequirement {
  resource: Resource;
  action: Action;
}

export function toPermissionKey(resource: Resource, action: Action): string {
  return `${resource}:${action}`;
}

export function buildPermissionLookup(entries: Array<{
  resource: Resource;
  action: Action;
  granted: boolean;
}>): PermissionLookup {
  const allow = new Set<string>();
  const deny = new Set<string>();

  for (const entry of entries) {
    const key = toPermissionKey(entry.resource, entry.action);
    if (entry.granted) {
      allow.add(key);
      deny.delete(key);
    } else {
      deny.add(key);
      allow.delete(key);
    }
  }

  return { allow, deny };
}

export function canFromLookup(lookup: PermissionLookup, resource: Resource, action: Action): boolean {
  const exact = toPermissionKey(resource, action);
  const manage = toPermissionKey(resource, 'MANAGE');

  if (lookup.deny.has(exact)) return false;
  if (lookup.allow.has(exact)) return true;

  if (lookup.deny.has(manage)) return false;
  if (lookup.allow.has(manage)) return true;

  return false;
}

export function canManageFromLookup(lookup: PermissionLookup, resource: Resource): boolean {
  return canFromLookup(lookup, resource, 'MANAGE');
}

export function hasAnyFromLookup(lookup: PermissionLookup, list: PermissionRequirement[]): boolean {
  return list.some((item) => canFromLookup(lookup, item.resource, item.action));
}

export function toLookupFromEffective(items: EffectivePermissionItem[]): PermissionLookup {
  return buildPermissionLookup(
    items.map((item) => ({
      resource: item.resource,
      action: item.action,
      granted: item.granted,
    })),
  );
}

const roleDefaults: Record<Role, PermissionRequirement[]> = {
  ADMIN: RESOURCES.map((resource) => ({ resource, action: 'MANAGE' })),
  AGENT: [
    { resource: 'CLIENTS', action: 'CREATE' },
    { resource: 'CLIENTS', action: 'READ' },
    { resource: 'CLIENTS', action: 'UPDATE' },
    { resource: 'CLIENT_KYC', action: 'CREATE' },
    { resource: 'CLIENT_KYC', action: 'READ' },
    { resource: 'CLIENT_KYC', action: 'UPDATE' },
    { resource: 'CLIENT_DOCUMENTS', action: 'CREATE' },
    { resource: 'CLIENT_DOCUMENTS', action: 'READ' },
    { resource: 'CLIENT_DOCUMENTS', action: 'UPDATE' },
    { resource: 'CLIENT_WORKFLOW', action: 'UPDATE' },
    { resource: 'POLICIES', action: 'CREATE' },
    { resource: 'POLICIES', action: 'READ' },
    { resource: 'POLICIES', action: 'UPDATE' },
    { resource: 'RISK_FACTORS', action: 'READ' },
    { resource: 'DOCUMENT_TYPES', action: 'READ' },
    { resource: 'COUNTRY_CODES', action: 'READ' },
  ],
  CUSTOMER: [
    { resource: 'POLICIES', action: 'READ' },
    { resource: 'CLIENT_DOCUMENTS', action: 'READ' },
    { resource: 'COUNTRY_CODES', action: 'READ' },
  ],
};

export function roleFallbackLookup(role: Role): PermissionLookup {
  return buildPermissionLookup(
    roleDefaults[role].map((item) => ({ ...item, granted: true })),
  );
}
