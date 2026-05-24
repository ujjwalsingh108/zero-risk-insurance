import {
  createPolicy,
  deletePolicy,
  fetchPolicies,
  fetchPolicyById,
  fetchUsers,
  updatePolicy,
} from './index';
import type {
  CreatePolicyPayload,
  Policy,
  PolicyStatus,
  PolicyType,
  UpdatePolicyPayload,
  User,
} from './types';

export type NonMotorPolicyType = Exclude<PolicyType, 'AUTO'>;

export const NON_MOTOR_TYPES: NonMotorPolicyType[] = ['HOME', 'LIFE', 'HEALTH', 'COMMERCIAL'];

function isNonMotorType(type: PolicyType): type is NonMotorPolicyType {
  return NON_MOTOR_TYPES.includes(type as NonMotorPolicyType);
}

export async function fetchNonMotorPolicies(status?: PolicyStatus): Promise<Policy[]> {
  const policies = await fetchPolicies(status);
  return policies.filter((policy) => isNonMotorType(policy.type));
}

export async function fetchNonMotorPolicyById(policyId: string): Promise<Policy> {
  const policy = await fetchPolicyById(policyId);
  return policy;
}

export async function createNonMotorPolicy(payload: CreatePolicyPayload): Promise<Policy> {
  return createPolicy(payload);
}

export async function updateNonMotorPolicy(policyId: string, payload: UpdatePolicyPayload): Promise<Policy> {
  return updatePolicy(policyId, payload);
}

export async function softDeleteNonMotorPolicy(policyId: string, notes?: string): Promise<Policy> {
  return updatePolicy(policyId, {
    status: 'CANCELLED',
    ...(notes ? { notes } : {}),
  });
}

export async function restoreNonMotorPolicy(policyId: string, notes?: string): Promise<Policy> {
  return updatePolicy(policyId, {
    status: 'ACTIVE',
    ...(notes ? { notes } : {}),
  });
}

export async function hardDeleteNonMotorPolicy(policyId: string): Promise<{ message: string }> {
  return deletePolicy(policyId);
}

export async function fetchNonMotorHolders(): Promise<User[]> {
  return fetchUsers();
}
