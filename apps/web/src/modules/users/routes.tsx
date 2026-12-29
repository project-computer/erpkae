import type { Role } from '@/modules/auth';
import type { AppRoute } from '@/shared/types/navigation';
import { UsersPage } from './pages/UsersPage';
import { USERS_ROLES } from './permissions';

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
