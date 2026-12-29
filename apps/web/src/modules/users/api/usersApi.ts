import { request } from '@/shared/lib/apiClient';
import type { Role, UserAccount } from '@/modules/auth';

export interface CreateUserInput {
  username: string;
  name: string;
  role: Role;
  password: string;
}

export const usersApi = {
  list: () => request<UserAccount[]>('/users'),
  create: (body: CreateUserInput) =>
    request<UserAccount>('/users', { method: 'POST', body: JSON.stringify(body) }),
  /** Admin password reset. The API signs the account out of every device. */
  setPassword: (id: string, newPassword: string) =>
    request<UserAccount>(`/users/${id}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ newPassword }),
    }),
  /** Deactivation signs the account out at once; accounts are never deleted. */
  setActive: (id: string, active: boolean) =>
    request<UserAccount>(`/users/${id}`, { method: 'PATCH', body: JSON.stringify({ active }) }),
};
