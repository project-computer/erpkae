import type { Role } from '@/modules/auth';

export const BUDGET_ROLES: Role[] = ['engineer', 'office', 'admin'];

/** Only office adds work categories (tasks) and their budgets. */
export const canAddTask = (role: Role) => role === 'office';

/** Only office opens a new project. */
export const canCreateProject = (role: Role) => role === 'office';

/** Only engineers update task progress from the console. */
export const canUpdateProgress = (role: Role) => role === 'engineer';
