import { create } from 'zustand';
import type { ThemeMode } from '@erpkae/design-tokens';
import {
  isNonNegativeAmount,
  isPositiveAmount,
  isPositiveInt,
  nextId,
  wouldExceedBudget,
} from '../lib';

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

type SubmitReqResult = 'ok' | 'over_budget' | 'invalid' | 'insufficient';

interface ErpState {
  themeMode: ThemeMode;
  daysLeft: number;
  tasks: Task[];
  inventory: InventoryItem[];
  reqs: Requisition[];

  setThemeMode: (mode: ThemeMode) => void;
  submitReq: (taskId: string, itemId: string, qty: number) => SubmitReqResult;
  approveAdmin: (reqId: string) => void;
  issueStock: (reqId: string) => boolean;
  bumpProgress: (taskId: string, delta: number) => void;
  addTask: (name: string, budget: number, days?: number) => void;
  addItem: (name: string, unit: string, stock: number, price: number) => void;
  setItemPrice: (itemId: string, price: number) => boolean;
  receiveStock: (itemId: string, qty: number) => boolean;
}

export const useErpStore = create<ErpState>((set) => ({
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

  setThemeMode: (themeMode) => set({ themeMode }),

  submitReq: (taskId, itemId, qty) => {
    if (!isPositiveInt(qty)) return 'invalid';
    let result: SubmitReqResult = 'invalid';

    set((state) => {
      const task = state.tasks.find((t) => t.id === taskId);
      const item = state.inventory.find((i) => i.id === itemId);
      if (!task || !item || !isPositiveAmount(item.price)) return state;
      if (qty > item.stock) {
        result = 'insufficient';
        return state;
      }

      const totalCost = qty * item.price;
      const isOver = wouldExceedBudget(task, state.reqs, totalCost);
      const newReq: Requisition = {
        id: nextId('r'),
        taskId: task.id,
        taskName: task.name,
        itemId: item.id,
        itemName: item.name,
        unit: item.unit,
        qty,
        totalCost,
        status: isOver ? 'pending_admin' : 'pending_warehouse',
      };

      result = isOver ? 'over_budget' : 'ok';
      return { reqs: [newReq, ...state.reqs] };
    });

    return result;
  },

  approveAdmin: (reqId) =>
    set((state) => {
      const req = state.reqs.find((r) => r.id === reqId);
      if (!req || req.status !== 'pending_admin') return state;
      return {
        reqs: state.reqs.map((r) => (r.id === reqId ? { ...r, status: 'pending_warehouse' } : r)),
      };
    }),

  issueStock: (reqId) => {
    let issued = false;
    set((state) => {
      const req = state.reqs.find((r) => r.id === reqId);
      if (
        !req ||
        req.status !== 'pending_warehouse' ||
        !isPositiveInt(req.qty) ||
        !isNonNegativeAmount(req.totalCost)
      ) {
        return state;
      }
      const item = state.inventory.find((i) => i.id === req.itemId);
      if (!item || item.stock < req.qty) return state;
      const task = state.tasks.find((t) => t.id === req.taskId);
      if (!task) return state;

      issued = true;
      return {
        inventory: state.inventory.map((i) =>
          i.id === item.id ? { ...i, stock: i.stock - req.qty } : i
        ),
        tasks: state.tasks.map((t) =>
          t.id === task.id ? { ...t, actualCost: t.actualCost + req.totalCost } : t
        ),
        reqs: state.reqs.map((r) => (r.id === req.id ? { ...r, status: 'approved' } : r)),
      };
    });
    return issued;
  },

  bumpProgress: (taskId, delta) =>
    set((state) => {
      if (!Number.isFinite(delta)) return state;
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return state;
      const progress = Math.min(100, Math.max(0, target.progress + delta));
      if (progress === target.progress) return state;
      return {
        tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, progress } : t)),
      };
    }),

  addTask: (name, budget, days = 15) =>
    set((state) => {
      const trimmedName = name.trim();
      if (!trimmedName || !isPositiveAmount(budget) || !isPositiveInt(days)) return state;
      return {
        daysLeft: state.daysLeft + days,
        tasks: [
          ...state.tasks,
          {
            id: nextId('t'),
            name: trimmedName,
            budget,
            actualCost: 0,
            progress: 0,
            days,
          },
        ],
      };
    }),

  addItem: (name, unit, stock, price) =>
    set((state) => {
      const trimmedName = name.trim();
      const trimmedUnit = unit.trim();
      if (
        !trimmedName ||
        !trimmedUnit ||
        !isPositiveInt(stock) ||
        !isNonNegativeAmount(price)
      ) {
        return state;
      }
      return {
        inventory: [
          { id: nextId('i'), name: trimmedName, unit: trimmedUnit, stock, price },
          ...state.inventory,
        ],
      };
    }),

  setItemPrice: (itemId, price) => {
    if (!isPositiveAmount(price)) return false;
    let updated = false;
    set((state) => {
      const item = state.inventory.find((i) => i.id === itemId);
      if (!item || item.price > 0) return state;
      updated = true;
      return {
        inventory: state.inventory.map((i) => (i.id === itemId ? { ...i, price } : i)),
      };
    });
    return updated;
  },

  receiveStock: (itemId, qty) => {
    if (!isPositiveInt(qty)) return false;
    let received = false;
    set((state) => {
      const item = state.inventory.find((i) => i.id === itemId);
      if (!item) return state;
      received = true;
      return {
        inventory: state.inventory.map((i) =>
          i.id === itemId ? { ...i, stock: i.stock + qty } : i
        ),
      };
    });
    return received;
  },
}));
