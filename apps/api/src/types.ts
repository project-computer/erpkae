export type Role = 'office' | 'warehouse' | 'admin' | 'engineer';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  role: Role;
}

export type ReqStatus = 'pending_admin' | 'pending_warehouse' | 'approved' | 'rejected';

export interface Task {
  id: string;
  name: string;
  /** Only returned to roles allowed to see cost; null otherwise. */
  budget: number | null;
  /** Only returned to roles allowed to see cost; null otherwise. */
  actualCost: number | null;
  /** Budget minus actual cost; returned to every role. */
  remainingBudget: number;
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
  /** null when the item has no price yet (or the caller may not see prices). */
  unitPrice: number | null;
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
  /** Only returned to roles allowed to see cost; null otherwise. */
  snapshotPrice: number | null;
  /** Only returned to roles allowed to see cost; null otherwise. */
  totalCost: number | null;
  status: ReqStatus;
  createdAt: string;
}
