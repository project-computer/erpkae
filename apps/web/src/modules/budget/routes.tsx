import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';
import { BudgetPage } from './pages/BudgetPage';
import { BUDGET_ROLES } from './permissions';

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
