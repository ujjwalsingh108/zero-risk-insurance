import { apiRequest } from './client';
import type { CreateUserPayload, UpdateUserPayload, User } from './types';

export async function fetchUsers(): Promise<User[]> {
  return apiRequest<User[]>('/users');
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  return apiRequest<User>('/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateUser(userId: string, payload: UpdateUserPayload): Promise<User> {
  return apiRequest<User>(`/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deactivateUser(userId: string): Promise<User> {
  return updateUser(userId, { isActive: false });
}

export async function restoreUser(userId: string): Promise<User> {
  return updateUser(userId, { isActive: true });
}
