import type { Role } from '@/modules/auth';

export const REQUISITION_ROLES: Role[] = ['engineer', 'warehouse', 'office', 'admin'];

/** Engineers submit new requisitions. */
export const canCreateRequisition = (role: Role) => role === 'engineer';

/** Admin approves or rejects over-budget requisitions. */
export const canReviewRequisition = (role: Role) => role === 'admin';

/** Warehouse issues stock for requisitions already within budget. */
export const canIssueRequisition = (role: Role) => role === 'warehouse';
