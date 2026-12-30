import { lazy } from 'react';
import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';

import { BUDGET_ROLES } from './permissions';

const BudgetPage = lazy(() => import('./pages/BudgetPage').then((module) => ({ default: module.BudgetPage })));

export const budgetRoutes: AppRoute<Role>[] = [
  {
    id: 'budget',
    path: '/budget',
    title: 'งบประมาณ',
    navLabel: 'งบประมาณ',
    navShortLabel: 'งบ',
    icon: 'budget',
    roles: BUDGET_ROLES,
    component: BudgetPage,
  },
];
