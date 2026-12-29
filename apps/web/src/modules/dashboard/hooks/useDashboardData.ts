import { useMemo } from 'react';
import type { Role } from '@/modules/auth';
import { useProjects, type Project } from '@/modules/budget';
import { LOW_STOCK, useInventory, type InventoryItem } from '@/modules/inventory';
import { useRequisitions, type Requisition } from '@/modules/requisitions';
import { percent } from '@/shared/utils/format';

const EMPTY_REQUISITIONS: Requisition[] = [];
const EMPTY_INVENTORY: InventoryItem[] = [];

/** How many open items and recent requisitions the overview lists at most. */
export const DASHBOARD_OPEN_ROWS = 6;
export const DASHBOARD_RECENT_ROWS = 5;

/** Composes read-only queries from the budget, inventory and requisitions modules for one project. */
export function useDashboardData(role: Role, project: Project | undefined) {
  const projectsQuery = useProjects();
  const inventoryQuery = useInventory();
  const projectId = project?.id;
  // Both lists come filtered and limited from the server; only the order is decided here.
  const openQuery = useRequisitions(
    { projectId, status: 'open', limit: DASHBOARD_OPEN_ROWS },
    { enabled: projectId !== undefined }
  );
  const recentQuery = useRequisitions(
    { projectId, limit: DASHBOARD_RECENT_ROWS },
    { enabled: projectId !== undefined }
  );

  const inventory = inventoryQuery.data ?? EMPTY_INVENTORY;

  const summary = useMemo(() => {
    const tasks = project?.tasks ?? [];
    const budgetSatang = tasks.reduce((s, t) => s + (t.budgetSatang ?? 0), 0);
    const actualSatang = tasks.reduce((s, t) => s + (t.actualCostSatang ?? 0), 0);
    return {
      budgetSatang,
      actualSatang,
      remainingSatang: tasks.reduce((s, t) => s + t.remainingBudgetSatang, 0),
      percent: percent(actualSatang, budgetSatang),
      progress:
        tasks.length > 0
          ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
          : 0,
    };
  }, [project]);

  // Each role sees its own queue first: admin what waits for approval, warehouse what waits for issue.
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
    return (openQuery.data?.items ?? EMPTY_REQUISITIONS)
      .slice()
      .sort((a, b) => rank(a) - rank(b));
  }, [openQuery.data, role]);

  const lowStock = useMemo(
    () => inventory.filter((i) => i.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock),
    [inventory]
  );

  const error = openQuery.error ?? recentQuery.error ?? inventoryQuery.error ?? projectsQuery.error;
  const refetch = () =>
    Promise.all([projectsQuery.refetch(), inventoryQuery.refetch(), openQuery.refetch(), recentQuery.refetch()]);

  return {
    summary,
    pending,
    /** Every open requisition of the project, not only the rows listed. */
    pendingCount: openQuery.data?.counts.open ?? 0,
    lowStock,
    recent: recentQuery.data?.items ?? EMPTY_REQUISITIONS,
    recentCount: recentQuery.data?.total ?? 0,
    loading: projectsQuery.isLoading || openQuery.isLoading || recentQuery.isLoading || inventoryQuery.isLoading,
    error,
    refetch,
  };
}
