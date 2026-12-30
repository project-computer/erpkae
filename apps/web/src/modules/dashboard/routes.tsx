import { lazy } from 'react';
import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';

import { DASHBOARD_ROLES } from './permissions';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })));

export const dashboardRoutes: AppRoute<Role>[] = [
  {
    id: 'overview',
    path: '/overview',
    title: 'ภาพรวม',
    navLabel: 'ภาพรวม',
    navShortLabel: 'ภาพรวม',
    icon: 'overview',
    roles: DASHBOARD_ROLES,
    component: DashboardPage,
  },
];
