import type { Role } from '@/modules/auth';

export const USERS_ROLES: Role[] = ['admin'];

/** Only admin manages accounts. */
export const canManageUsers = (role: Role) => role === 'admin';
