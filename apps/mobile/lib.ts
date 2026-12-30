import type { Requisition, Task } from './store/useErpStore';

/** Finite amount strictly above zero (prices, budgets, positive quantities). */
export function isPositiveAmount(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/** Finite amount at or above zero (e.g. an item that still awaits its price). */
export function isNonNegativeAmount(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

/** Whole number strictly above zero (quantities and stock counts). */
export function isPositiveInt(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

/** Strip signs, decimals and letters so integer fields only ever hold digits. */
export function sanitizeIntInput(text: string): string {
  return text.replace(/\D+/g, '').replace(/^0+(?=\d)/, '');
}

/** Keep a non-negative amount with at most two decimal places. */
export function sanitizeAmountInput(text: string): string {
  const cleaned = text.replace(/[^0-9.]/g, '');
  const dot = cleaned.indexOf('.');
  const whole = (dot === -1 ? cleaned : cleaned.slice(0, dot)).replace(/^0+(?=\d)/, '');
  if (dot === -1) return whole;
  const fraction = cleaned.slice(dot + 1).replace(/\./g, '').slice(0, 2);
  return `${whole || '0'}.${fraction}`;
}

/** Thai baht with a consistent sign: `฿1,250` and `-฿1,250`. */
export function formatTHB(value: number): string {
  if (!Number.isFinite(value)) return '฿0';
  const amount = Math.abs(value).toLocaleString('en-US');
  return value < 0 ? `-฿${amount}` : `฿${amount}`;
}

let idCounter = 0;

/** Collision-free id: timestamp plus a per-session sequence number. */
export function nextId(prefix: string): string {
  idCounter = (idCounter + 1) % Number.MAX_SAFE_INTEGER;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

export interface BudgetSummary {
  budget: number;
  actual: number;
  remaining: number;
  /** Share of budget spent, clamped to 0–100. */
  usedPct: number;
  /** Average task progress, clamped to 0–100. */
  workPct: number;
}

const clampPct = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

/** Totals shared by every budget view so clamping and rounding stay identical. */
export function summarizeBudget(tasks: readonly Task[]): BudgetSummary {
  let budget = 0;
  let actual = 0;
  let progress = 0;
  for (const task of tasks) {
    budget += task.budget;
    actual += task.actualCost;
    progress += task.progress;
  }
  return {
    budget,
    actual,
    remaining: budget - actual,
    usedPct: budget > 0 ? clampPct((actual / budget) * 100) : 0,
    workPct: tasks.length > 0 ? clampPct(progress / tasks.length) : 0,
  };
}

/** Costs already committed to a task: actual spending plus open requisitions. */
function committedCost(task: Task, reqs: readonly Requisition[]): number {
  let open = 0;
  for (const r of reqs) {
    if (r.taskId === task.id && (r.status === 'pending_admin' || r.status === 'pending_warehouse')) {
      open += r.totalCost;
    }
  }
  return task.actualCost + open;
}

/** Budget left once open requisitions are reserved. */
export function remainingBudget(task: Task, reqs: readonly Requisition[]): number {
  return task.budget - committedCost(task, reqs);
}

/** Whether adding `additionalCost` would push the task past its budget. */
export function wouldExceedBudget(
  task: Task,
  reqs: readonly Requisition[],
  additionalCost: number
): boolean {
  return committedCost(task, reqs) + additionalCost > task.budget;
}
