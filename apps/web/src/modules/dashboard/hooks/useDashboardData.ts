import { useMemo } from 'react';
import type { Role } from '@/modules/auth';
import { useProjects } from '@/modules/budget';
import { LOW_STOCK, useInventory, type InventoryItem } from '@/modules/inventory';
import { useRequisitions, type Requisition } from '@/modules/requisitions';
import { percent } from '@/shared/utils/format';

const EMPTY_REQUISITIONS: Requisition[] = [];
const EMPTY_INVENTORY: InventoryItem[] = [];

/** Composes read-only queries from the budget, inventory and requisitions modules. */
export function useDashboardData(role: Role) {
  const projectsQuery = useProjects();
  const requisitionsQuery = useRequisitions();
  const inventoryQuery = useInventory();

  const project = projectsQuery.data?.[0];
  const requisitions = requisitionsQuery.data ?? EMPTY_REQUISITIONS;
  const inventory = inventoryQuery.data ?? EMPTY_INVENTORY;

  const summary = useMemo(() => {
    const tasks = project?.tasks ?? [];
    const budget = tasks.reduce((s, t) => s + (t.budget ?? 0), 0);
    const actual = tasks.reduce((s, t) => s + (t.actualCost ?? 0), 0);
    return {
      budget,
      actual,
      remaining: tasks.reduce((s, t) => s + t.remainingBudget, 0),
      percent: percent(actual, budget),
      progress:
        tasks.length > 0
          ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
          : 0,
    };
  }, [project]);

  const pending = useMemo(() => {
    const rank = (r: Requisition) =>
      role === 'admin'
        ? r.status === 'pending_admin'
          ? 0
          : 1
        : role === 'warehouse'
          ? r.status === 'pending_warehouse'
            ? 0
            : 1
          : 0;
    return requisitions
      .filter((r) => r.status === 'pending_admin' || r.status === 'pending_warehouse')
      .sort((a, b) => rank(a) - rank(b));
  }, [requisitions, role]);

  const lowStock = useMemo(
    () => inventory.filter((i) => i.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock),
    [inventory]
  );

  const recent = requisitions.slice(0, 5);
  const loading =
    projectsQuery.isLoading || requisitionsQuery.isLoading || inventoryQuery.isLoading;

  return { project, requisitions, inventory, summary, pending, lowStock, recent, loading };
}
