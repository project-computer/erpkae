import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';
import { InventoryPage } from './pages/InventoryPage';
import { INVENTORY_ROLES } from './permissions';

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
