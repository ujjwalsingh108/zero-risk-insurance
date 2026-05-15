import type { Action, EffectivePermissionItem, Resource } from '../api/types';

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
  'INTERMEDIARIES',
  'COMMISSIONS',
  'PORTFOLIO_TRANSFERS',
  'REPORTS',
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
