export type ReqStatus = 'pending_admin' | 'pending_warehouse' | 'approved' | 'rejected';

/** Status filters the list accepts: one status, or a group of them. */
export type ReqListStatus = 'all' | 'open' | 'closed' | ReqStatus;

export interface Requisition {
  id: string;
  projectId: string;
  taskId: string;
  taskName: string;
  itemId: string;
  itemName: string;
  unit: string;
  qty: number;
  /** Money fields are integer satang (1 baht = 100 satang). Price snapshot; only returned to roles allowed to see cost. */
  snapshotPriceSatang: number | null;
  /** Qty × snapshot price; only returned to roles allowed to see cost. */
  totalCostSatang: number | null;
  /** Stock of the item right now, so the detail pane does not depend on the inventory list. */
  itemStock: number;
  /** Current price per unit; null when unpriced or the caller may not see prices. */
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

/** Counts behind the status tabs. They follow the project but ignore the active tab and search. */
export interface RequisitionCounts {
  all: number;
  open: number;
  closed: number;
  pending_admin: number;
  pending_warehouse: number;
  approved: number;
  rejected: number;
}

export interface RequisitionListParams {
  projectId?: string;
  status?: ReqListStatus;
  /** Case-insensitive match on item, task, unit and id. */
  q?: string;
  /** Rows per page, 1–200 (the server defaults to 50). */
  limit?: number;
  offset?: number;
}

/** One page of requisitions, newest first. */
export interface RequisitionPage {
  items: Requisition[];
  /** Rows matching the current filter and search, across all pages. */
  total: number;
  counts: RequisitionCounts;
  limit: number;
  offset: number;
}

export type RequisitionAction = 'approve' | 'reject' | 'issue';

export interface CreateRequisitionInput {
  projectId: string;
  taskId: string;
  itemId: string;
  qty: number;
}
