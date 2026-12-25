import type { Role } from '@/modules/auth';

export const INVENTORY_ROLES: Role[] = ['warehouse', 'office', 'admin'];

/** Only office can create a fully priced material from the console. */
export const canManageInventory = (role: Role) => role === 'office';
