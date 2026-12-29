import type { Role } from '@/modules/auth';

export const INVENTORY_ROLES: Role[] = ['warehouse', 'office', 'admin'];

/** Office creates a priced material and sets or changes prices. */
export const canManagePrices = (role: Role) => role === 'office';

/** Warehouse receives stock, both for new materials and against existing ones. */
export const canReceiveStock = (role: Role) => role === 'warehouse';
