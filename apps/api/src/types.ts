export const ROLES = ['engineer', 'warehouse', 'office', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const REQ_STATUSES = ['pending_admin', 'pending_warehouse', 'approved', 'rejected'] as const;
export type ReqStatus = (typeof REQ_STATUSES)[number];

/** Status filters accepted by the requisition list: one status, or a group of them. */
export type ReqListStatus = 'all' | 'open' | 'closed' | ReqStatus;

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  role: Role;
}

/** A staff account as seen by an admin. Never includes the password hash. */
export interface UserAccount {
  id: string;
  username: string;
  name: string;
  role: Role;
  /** False once an admin deactivates the account; signing in and existing sessions are refused. */
  active: boolean;
  createdAt: string;
}

export interface Task {
  id: string;
  name: string;
  /** Money fields are integer satang (1 baht = 100 satang). Only returned to roles allowed to see cost; null otherwise. */
  budgetSatang: number | null;
  /** Only returned to roles allowed to see cost; null otherwise. */
  actualCostSatang: number | null;
  /** Budget minus actual cost; returned to every role. */
  remainingBudgetSatang: number;
  progress: number;
  durationDays: number;
}

export interface Project {
  id: string;
  name: string;
  totalDays: number;
  remainingDays: number;
  tasks: Task[];
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  stock: number;
  /** Price per unit in satang; null when the item has no price yet (or the caller may not see prices). */
  unitPriceSatang: number | null;
  /** False until office sets a unit price; unpriced items cannot be requisitioned. */
  priced: boolean;
}

export interface Requisition {
  id: string;
  projectId: string;
  taskId: string;
  taskName: string;
  itemId: string;
  itemName: string;
  unit: string;
  qty: number;
  /** Price snapshot in satang; only returned to roles allowed to see cost, null otherwise. */
  snapshotPriceSatang: number | null;
  /** Qty × snapshot price in satang; only returned to roles allowed to see cost, null otherwise. */
  totalCostSatang: number | null;
  /** Stock of the item right now, so the detail view does not depend on the inventory list. */
  itemStock: number;
  /** Current price per unit in satang; null when unpriced or the caller may not see prices. */
  itemUnitPriceSatang: number | null;
  status: ReqStatus;
  createdAt: string;
  /** Who acted on this requisition. Null for rows created before actors were recorded. */
  createdByName: string | null;
  approvedByName: string | null;
  approvedAt: string | null;
  rejectedByName: string | null;
  rejectedAt: string | null;
  issuedByName: string | null;
  issuedAt: string | null;
}

/** Counts behind the status tabs. They ignore the active tab and search, but follow the project. */
export interface RequisitionCounts {
  all: number;
  open: number;
  closed: number;
  pending_admin: number;
  pending_warehouse: number;
  approved: number;
  rejected: number;
}

export interface RequisitionListQuery {
  projectId?: string;
  status?: ReqListStatus;
  /** Case-insensitive match on item, task, unit and id. */
  q?: string;
  limit?: number;
  offset?: number;
}

export interface RequisitionPage {
  items: Requisition[];
  /** Rows matching the current filter and search. */
  total: number;
  counts: RequisitionCounts;
  limit: number;
  offset: number;
}

export interface AuditQuery {
  entityType?: string;
  entityId?: string;
  limit?: number;
}

/** One entry of the append-only action trail. */
export interface AuditEntry {
  id: number;
  at: string;
  userId: string | null;
  userName: string | null;
  action: string;
  entityType: string;
  entityId: string;
  /** Small JSON object with the facts of the action (quantities, before/after values; money in satang). */
  detail: Record<string, unknown> | null;
}

export interface AuditPage {
  items: AuditEntry[];
}

/** Deployment facts for `GET /health`. */
export interface HealthInfo {
  ok: true;
  service: 'erpkae-api';
  version: string;
  /** Commit the image was built from, or null outside a release pipeline. */
  commit: string | null;
  /** True when the database holds the sample project and materials. */
  demo: boolean;
}
