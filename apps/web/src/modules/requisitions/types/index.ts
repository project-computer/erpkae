export type ReqStatus = 'pending_admin' | 'pending_warehouse' | 'approved' | 'rejected';

export interface Requisition {
  id: string;
  projectId: string;
  taskId: string;
  taskName: string;
  itemId: string;
  itemName: string;
  unit: string;
  qty: number;
  /** Only returned to roles allowed to see cost. */
  snapshotPrice: number | null;
  /** Only returned to roles allowed to see cost. */
  totalCost: number | null;
  status: ReqStatus;
  createdAt: string;
}

export type RequisitionAction = 'approve' | 'reject' | 'issue';

export interface CreateRequisitionInput {
  projectId: string;
  taskId: string;
  itemId: string;
  qty: number;
}
