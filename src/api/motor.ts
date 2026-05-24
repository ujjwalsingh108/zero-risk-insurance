import {
  createPolicy,
  fetchPolicies,
  fetchPolicyById,
  fetchUsers,
  updatePolicy,
} from './index';
import type {
  CreatePolicyPayload,
  Policy,
  PolicyStatus,
  UpdatePolicyPayload,
  User,
} from './types';

function enforceMotorPolicy(policy: Policy): Policy {
  return policy;
}

export async function fetchMotorPolicies(status?: PolicyStatus): Promise<Policy[]> {
  const policies = await fetchPolicies(status);
  return policies.filter((policy) => policy.type === 'AUTO').map(enforceMotorPolicy);
}

export async function fetchMotorPolicyById(policyId: string): Promise<Policy> {
  const policy = await fetchPolicyById(policyId);
  return enforceMotorPolicy(policy);
}

export async function createMotorPolicy(payload: Omit<CreatePolicyPayload, 'type'>): Promise<Policy> {
  return createPolicy({
    ...payload,
    type: 'AUTO',
  });
}

export async function updateMotorPolicy(policyId: string, payload: UpdatePolicyPayload): Promise<Policy> {
  return updatePolicy(policyId, payload);
}

export async function softDeleteMotorPolicy(policyId: string, notes?: string): Promise<Policy> {
  return updatePolicy(policyId, {
    status: 'CANCELLED',
    ...(notes ? { notes } : {}),
  });
}

export async function fetchMotorHolders(): Promise<User[]> {
  return fetchUsers();
}
