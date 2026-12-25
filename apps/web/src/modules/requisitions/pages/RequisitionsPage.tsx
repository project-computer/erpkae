import { useCallback, useMemo, useState } from 'react';
import { canSeePrice, useAuth } from '@/modules/auth';
import { useProjects } from '@/modules/budget';
import { useInventory, type InventoryItem } from '@/modules/inventory';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { btn } from '@/shared/components/ui/styles';
import { useToast } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { useNavigation } from '@/shared/lib/navigation';
import { daysText } from '@/shared/utils/format';
import { CreateRequisitionDialog } from '../components/CreateRequisitionDialog';
import {
  RequisitionConfirmDialog,
  type ConfirmState,
} from '../components/RequisitionConfirmDialog';
import { RequisitionDetail } from '../components/RequisitionDetail';
import { RequisitionQueue } from '../components/RequisitionQueue';
import type { RequisitionFilter } from '../constants';
import {
  useApproveRequisition,
  useIssueRequisition,
  useRejectRequisition,
  useRequisitions,
} from '../hooks/useRequisitions';
import { canCreateRequisition } from '../permissions';
import type { Requisition } from '../types';

const EMPTY_REQUISITIONS: Requisition[] = [];
const EMPTY_INVENTORY: InventoryItem[] = [];

export function RequisitionsPage() {
  const { user } = useAuth();
  const { location, navigate } = useNavigation();
  const locationSearch = location.search;
  const { notify } = useToast();
  const projectsQuery = useProjects();
  const inventoryQuery = useInventory();
  const requisitionsQuery = useRequisitions();
  const approveRequisition = useApproveRequisition();
  const rejectRequisition = useRejectRequisition();
  const issueRequisition = useIssueRequisition();

  const [filter, setFilter] = useState<RequisitionFilter>('all');
  const [search, setSearch] = useState('');
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const role = user?.role ?? 'engineer';
  const seePrice = canSeePrice(role);
  const project = projectsQuery.data?.[0];
  const inventory = inventoryQuery.data ?? EMPTY_INVENTORY;
  const requisitions = requisitionsQuery.data ?? EMPTY_REQUISITIONS;
  const loading =
    projectsQuery.isLoading || inventoryQuery.isLoading || requisitionsQuery.isLoading;

  const selectedId = new URLSearchParams(locationSearch).get('req');
  const select = useCallback(
    (id: string | null) => {
      navigate(id ? `/requisitions?req=${encodeURIComponent(id)}` : '/requisitions', {
        replace: true,
      });
    },
    [navigate]
  );

  const counts = useMemo(() => {
    const c: Record<RequisitionFilter, number> = {
      all: requisitions.length,
      closed: 0,
      pending_admin: 0,
      pending_warehouse: 0,
      approved: 0,
      rejected: 0,
    };
    for (const r of requisitions) {
      if (r.status === 'approved' || r.status === 'rejected') c.closed++;
      else c[r.status]++;
    }
    return c;
  }, [requisitions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requisitions.filter((r) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'closed'
          ? r.status === 'approved' || r.status === 'rejected'
          : r.status === filter);
      if (!matchesFilter) return false;
      if (!q) return true;
      return [r.itemName, r.taskName, r.id, r.unit].some((v) => v.toLowerCase().includes(q));
    });
  }, [requisitions, filter, search]);

  const explicit = filtered.find((r) => r.id === selectedId) ?? null;
  const active = explicit ?? filtered[0] ?? null;
  const mobileOpen = explicit !== null;

  const activeItem = inventory.find((i) => i.id === active?.itemId);
  const activeTask = project?.tasks.find((t) => t.id === active?.taskId);

  const busy =
    approveRequisition.isPending || rejectRequisition.isPending || issueRequisition.isPending;

  const handleConfirm = async () => {
    if (!confirm) return;
    const { kind, req } = confirm;
    setActionError(null);
    try {
      if (kind === 'approve') await approveRequisition.mutateAsync(req.id);
      else if (kind === 'reject') await rejectRequisition.mutateAsync(req.id);
      else await issueRequisition.mutateAsync(req.id);
      notify(
        kind === 'approve'
          ? 'อนุมัติใบเบิกแล้ว'
          : kind === 'reject'
            ? 'ปฏิเสธใบเบิกแล้ว'
            : 'จ่ายของแล้ว · ตัดสต็อกและต้นทุนโครงการอัปเดต'
      );
      setConfirm(null);
    } catch (err) {
      setActionError(errorMessage(err, 'ดำเนินการไม่สำเร็จ'));
    }
  };

  const openConfirm = (state: ConfirmState) => {
    setActionError(null);
    setConfirm(state);
  };

  const cancelConfirm = () => {
    setConfirm(null);
    setActionError(null);
  };

  return (
    <>
      <PageHeader
        title="ใบเบิกวัสดุ"
        context={
          <>
            <span>{project?.name ?? 'โครงการ'}</span>
            <span className="opacity-50">·</span>
            <span>{daysText(project?.remainingDays)}</span>
          </>
        }
        actions={
          canCreateRequisition(role) ? (
            <button type="button" className={btn('primary')} onClick={() => setCreateOpen(true)}>
              ส่งใบเบิก
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-[380px_minmax(0,1fr)] items-start gap-6 max-split:grid-cols-1">
        <RequisitionQueue
          filtered={filtered}
          counts={counts}
          filter={filter}
          search={search}
          activeId={active?.id ?? null}
          loading={loading}
          hiddenOnMobile={mobileOpen}
          canSeePrice={seePrice}
          onFilterChange={setFilter}
          onSearchChange={setSearch}
          onSelect={select}
        />

        <RequisitionDetail
          active={active}
          project={project}
          activeItem={activeItem}
          activeTask={activeTask}
          role={role}
          canSeePrice={seePrice}
          loading={loading}
          mobileOpen={mobileOpen}
          onBack={() => select(null)}
          onAction={(kind, req) => openConfirm({ kind, req })}
        />
      </div>

      <RequisitionConfirmDialog
        confirm={confirm}
        project={project}
        inventory={inventory}
        canSeePrice={seePrice}
        busy={busy}
        error={actionError}
        onConfirm={() => void handleConfirm()}
        onCancel={cancelConfirm}
      />

      <CreateRequisitionDialog
        open={createOpen}
        project={project}
        inventory={inventory}
        onClose={() => setCreateOpen(false)}
        onCreated={select}
      />
    </>
  );
}
