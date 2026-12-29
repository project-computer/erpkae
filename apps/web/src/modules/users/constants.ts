import { ROLE_LABEL, type Role } from '@/modules/auth';

/** Roles in the order they are offered when creating an account. */
export const ROLE_VALUES: readonly Role[] = ['engineer', 'warehouse', 'office', 'admin'];

export const ROLE_OPTIONS = ROLE_VALUES.map((role) => ({ value: role, label: ROLE_LABEL[role] }));
