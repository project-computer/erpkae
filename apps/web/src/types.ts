export type Role = 'office' | 'warehouse' | 'admin' | 'engineer';

export type ReqStatus = 'pending_admin' | 'pending_warehouse' | 'approved' | 'rejected';

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
}

export interface Task {
  id: string;
  name: string;
  budget: number;
  actualCost: number;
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
  /** Only returned to roles allowed to see cost. */
  unitPrice: number | null;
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
  /** Only returned to roles allowed to see cost. */
  snapshotPrice: number | null;
  /** Only returned to roles allowed to see cost. */
  totalCost: number | null;
  status: ReqStatus;
  createdAt: string;
}
