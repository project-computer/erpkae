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
  unitPrice: number;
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
  snapshotPrice: number;
  totalCost: number;
  status: ReqStatus;
  createdAt: string;
}
