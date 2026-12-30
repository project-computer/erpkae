import { lazy } from 'react';
import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';

import { INVENTORY_ROLES } from './permissions';

const InventoryPage = lazy(() => import('./pages/InventoryPage').then((module) => ({ default: module.InventoryPage })));

export const inventoryRoutes: AppRoute<Role>[] = [
  {
    id: 'inventory',
    path: '/inventory',
    title: 'คลังวัสดุ',
    navLabel: 'คลังวัสดุ',
    navShortLabel: 'คลัง',
    icon: 'inventory',
    roles: INVENTORY_ROLES,
    component: InventoryPage,
  },
];
