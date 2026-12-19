import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import type { InventoryItem, Project, Requisition, Role } from '../types';

/**
 * One data source for the whole console: the three API collections, the demo
 * role, and a `run` wrapper that reloads after every successful mutation.
 */
export function useErp() {
  const [role, setRole] = useState<Role>('admin');
  const [projects, setProjects] = useState<Project[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [requisitions, setRequisitions] = useState<Requisition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, i, r] = await Promise.all([api.projects(), api.inventory(), api.requisitions()]);
      setProjects(p);
      setInventory(i);
      setRequisitions(r);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'โหลดข้อมูลไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /**
   * Run a mutation, then reload. Returns the mutation's result, or null when it
   * failed (the error is surfaced in the shell).
   */
  const run = useCallback(
    async <T,>(task: () => Promise<T>): Promise<T | null> => {
      setBusy(true);
      setError(null);
      try {
        const result = await task();
        await load();
        return result;
      } catch (e) {
        setError(e instanceof Error ? e.message : 'ดำเนินการไม่สำเร็จ');
        return null;
      } finally {
        setBusy(false);
      }
    },
    [load]
  );

  return {
    role,
    setRole,
    projects,
    inventory,
    requisitions,
    loading,
    error,
    busy,
    load,
    run,
    setError,
  };
}
