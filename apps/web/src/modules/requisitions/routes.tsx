import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';
import { RequisitionsPage } from './pages/RequisitionsPage';
import { REQUISITION_ROLES } from './permissions';

export const requisitionsRoutes: AppRoute<Role>[] = [
  {
    id: 'requisitions',
    path: '/requisitions',
    title: 'ใบเบิกวัสดุ',
    navLabel: 'ใบเบิกวัสดุ',
    navShortLabel: 'ใบเบิก',
    icon: 'requisitions',
    roles: REQUISITION_ROLES,
    component: RequisitionsPage,
  },
];
