import { lazy } from 'react';
import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';

import { REQUISITION_ROLES } from './permissions';

const RequisitionsPage = lazy(() => import('./pages/RequisitionsPage').then((module) => ({ default: module.RequisitionsPage })));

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
