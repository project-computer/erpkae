import { lazy } from 'react';
import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';

import { USERS_ROLES } from './permissions';

const UsersPage = lazy(() => import('./pages/UsersPage').then((module) => ({ default: module.UsersPage })));

export const usersRoutes: AppRoute<Role>[] = [
  {
    id: 'users',
    path: '/users',
    title: 'ผู้ใช้งาน',
    navLabel: 'ผู้ใช้งาน',
    navShortLabel: 'ผู้ใช้',
    icon: 'users',
    roles: USERS_ROLES,
    component: UsersPage,
  },
];
