import { create } from 'zustand';
import type { ThemeMode } from '@erpkae/design-tokens';

export type Role = 'engineer' | 'warehouse' | 'office' | 'admin';
export type ReqStatus = 'pending_admin' | 'pending_warehouse' | 'approved';

export interface Task {
  id: string;
  name: string;
  budget: number;
  actualCost: number;
  progress: number;
  days: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  stock: number;
  price: number;
}

export interface Requisition {
  id: string;
  taskId: string;
  taskName: string;
  itemId: string;
  itemName: string;
  unit: string;
  qty: number;
  totalCost: number;
  status: ReqStatus;
}

interface ErpState {
  role: Role;
  themeMode: ThemeMode;
  daysLeft: number;
  tasks: Task[];
  inventory: InventoryItem[];
  reqs: Requisition[];

  setRole: (role: Role) => void;
  setThemeMode: (mode: ThemeMode) => void;
  submitReq: (taskId: string, itemId: string, qty: number) => 'ok' | 'over_budget' | 'invalid';
  approveAdmin: (reqId: string) => void;
  issueStock: (reqId: string) => boolean;
  bumpProgress: (taskId: string, delta: number) => void;
  addTask: (name: string, budget: number, days?: number) => void;
  addItem: (name: string, unit: string, stock: number, price: number) => void;
  receiveStock: (itemId: string, qty: number) => boolean;
}

export const useErpStore = create<ErpState>((set, get) => ({
  role: 'engineer',
  themeMode: 'system',
  daysLeft: 45,
  tasks: [
    { id: 't1', name: 'งานฐานราก', budget: 400000, actualCost: 385000, progress: 100, days: 15 },
    {
      id: 't2',
      name: 'งานโครงสร้างเสา-คาน',
      budget: 600000,
      actualCost: 235000,
      progress: 45,
      days: 30,
    },
    { id: 't3', name: 'งานระบบไฟฟ้า-ประปา', budget: 300000, actualCost: 0, progress: 0, days: 20 },
  ],
  inventory: [
    { id: 'i1', name: 'ปูนซีเมนต์ปอร์ตแลนด์', unit: 'ถุง', stock: 240, price: 150 },
    { id: 'i2', name: 'เหล็กลวดข้ออ้อย 12mm', unit: 'เส้น', stock: 120, price: 250 },
    { id: 'i3', name: 'ทรายหยาบ', unit: 'คิว', stock: 35, price: 450 },
  ],
  reqs: [
    {
      id: 'r1',
      taskId: 't2',
      taskName: 'งานโครงสร้างเสา-คาน',
      itemId: 'i1',
      itemName: 'ปูนซีเมนต์ปอร์ตแลนด์',
      unit: 'ถุง',
      qty: 30,
      totalCost: 4500,
      status: 'pending_warehouse',
    },
  ],

  setRole: (role) => set({ role }),
  setThemeMode: (themeMode) => set({ themeMode }),

  submitReq: (taskId, itemId, qty) => {
    const { tasks, inventory, reqs } = get();
    const task = tasks.find((t) => t.id === taskId);
    const item = inventory.find((i) => i.id === itemId);
    if (!task || !item || item.price <= 0 || qty <= 0 || qty > item.stock) return 'invalid';

    const totalCost = qty * item.price;
    const isOver = task.actualCost + totalCost > task.budget;

    const newReq: Requisition = {
      id: `r_${Date.now()}`,
      taskId: task.id,
      taskName: task.name,
      itemId: item.id,
      itemName: item.name,
      unit: item.unit,
      qty,
      totalCost,
      status: isOver ? 'pending_admin' : 'pending_warehouse',
    };

    set({ reqs: [newReq, ...reqs] });
    return isOver ? 'over_budget' : 'ok';
  },

  approveAdmin: (reqId) =>
    set((state) => ({
      reqs: state.reqs.map((r) => (r.id === reqId ? { ...r, status: 'pending_warehouse' } : r)),
    })),

  issueStock: (reqId) => {
    const { reqs, inventory, tasks } = get();
    const req = reqs.find((r) => r.id === reqId);
    const item = inventory.find((i) => i.id === req?.itemId);
    if (!req || !item || item.stock < req.qty) return false;

    set({
      inventory: inventory.map((i) =>
        i.id === item.id ? { ...i, stock: i.stock - req.qty } : i
      ),
      tasks: tasks.map((t) =>
        t.id === req.taskId ? { ...t, actualCost: t.actualCost + req.totalCost } : t
      ),
      reqs: reqs.map((r) => (r.id === req.id ? { ...r, status: 'approved' } : r)),
    });
    return true;
  },

  bumpProgress: (taskId, delta) =>
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.id === taskId ? { ...t, progress: Math.min(100, Math.max(0, t.progress + delta)) } : t
      ),
    })),

  addTask: (name, budget, days = 15) =>
    set((state) => ({
      daysLeft: state.daysLeft + days,
      tasks: [
        ...state.tasks,
        { id: `t_${Date.now()}`, name, budget, actualCost: 0, progress: 0, days },
      ],
    })),

  addItem: (name, unit, stock, price) =>
    set((state) => ({
      inventory: [{ id: `i_${Date.now()}`, name, unit, stock, price }, ...state.inventory],
    })),

  receiveStock: (itemId, qty) => {
    const { inventory } = get();
    const item = inventory.find((i) => i.id === itemId);
    if (!item || !Number.isInteger(qty) || qty <= 0) return false;
    set({
      inventory: inventory.map((i) => (i.id === itemId ? { ...i, stock: i.stock + qty } : i)),
    });
    return true;
  },
}));
