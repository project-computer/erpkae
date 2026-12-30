import { useCallback, useState } from 'react';
import { canSeePrice, useAuth } from '@/modules/auth';
import { ProjectContext, useSelectedProject } from '@/modules/budget';
import { useInventory, type InventoryItem } from '@/modules/inventory';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { PANEL, PANEL_BODY, btn } from '@/shared/components/ui/styles';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { useToast } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { useNavigation } from '@/shared/lib/navigation';
import { CreateRequisitionDialog } from '../components/CreateRequisitionDialog';
import {
  RequisitionConfirmDialog,
  type ConfirmState,
} from '../components/RequisitionConfirmDialog';
import { RequisitionDetail } from '../components/RequisitionDetail';
import { RequisitionQueue } from '../components/RequisitionQueue';
import { DEFAULT_FILTER, type RequisitionFilter } from '../constants';
import {
  useApproveRequisition,
  useIssueRequisition,
  useRequisition,
  useRequisitions,
  useRejectRequisition,
} from '../hooks/useRequisitions';
import { canCreateRequisition } from '../permissions';

const EMPTY_INVENTORY: InventoryItem[] = [];
/** Rows per step of "โหลดเพิ่ม". The server returns at most 200 rows in one response. */
const PAGE_SIZE = 50;
const MAX_ROWS = 200;

export function RequisitionsPage() {
  const { user } = useAuth();
  const { location, navigate } = useNavigation();
  const locationSearch = location.search;
  const { notify } = useToast();
  const role = user?.role ?? 'engineer';
  const seePrice = canSeePrice(role);

  const {
    project,
    projects,
    isLoading: projectsLoading,
    error: projectsError,
    refetch: refetchProjects,
  } = useSelectedProject();
  const projectId = project?.id;
  const inventoryQuery = useInventory();

  // Each role opens on the queue it has to act on.
  const [filter, setFilter] = useState<RequisitionFilter>(() => DEFAULT_FILTER[role]);
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Matching happens on the server, once typing pauses.
  const term = useDebouncedValue(search.trim(), 300);
  const pageQuery = useRequisitions(
    { projectId, status: filter, q: term || undefined, limit },
    { enabled: projectId !== undefined }
  );
  const page = pageQuery.data;
  const inventory = inventoryQuery.data ?? EMPTY_INVENTORY;

  // A new tab or search starts again from the first page.
  const changeFilter = useCallback((next: RequisitionFilter) => {
    setFilter(next);
    setLimit(PAGE_SIZE);
  }, []);
  const changeSearch = useCallback((next: string) => {
    setSearch(next);
    setLimit(PAGE_SIZE);
  }, []);

  const selectedId = new URLSearchParams(locationSearch).get('req');
  const select = useCallback(
    (id: string | null) => {
      navigate(id ? `/requisitions?req=${encodeURIComponent(id)}` : '/requisitions', {
        replace: true,
      });
    },
    [navigate]
  );

  // The selected row is on the loaded page, or — for a link from another screen — fetched by id.
  const fromPage = page?.items.find((r) => r.id === selectedId);
  const detailQuery = useRequisition(selectedId !== null && fromPage === undefined ? selectedId : null);
  const explicit = fromPage ?? (detailQuery.isSuccess ? detailQuery.data : null) ?? null;
  const active = explicit ?? page?.items[0] ?? null;
  const mobileOpen = explicit !== null;

  const activeProject = active ? projects.find((p) => p.id === active.projectId) : undefined;
  const activeTask = activeProject?.tasks.find((t) => t.id === active?.taskId);

  const shown = page?.items.length ?? 0;
  const total = page?.total ?? 0;
  // While another page loads, the previous rows stay on screen. Tell "load more" apart from a
  // changed tab, search or project by whether the rows on screen were asked for with this page size.
  const growing = pageQuery.isPlaceholderData && page !== undefined && page.limit !== limit;
  const refreshing = pageQuery.isPlaceholderData && !growing;
  const hasMore = shown < total && limit < MAX_ROWS;
  const capped = shown < total && limit >= MAX_ROWS;

  const approveRequisition = useApproveRequisition();
  const rejectRequisition = useRejectRequisition();
  const issueRequisition = useIssueRequisition();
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

  const noProjects = !projectsLoading && !projectsError && projects.length === 0;

  return (
    <>
      <PageHeader
        title="ใบเบิกวัสดุ"
        icon="requisitions"
        sub="สร้าง ตรวจสอบ อนุมัติ และจ่ายวัสดุตามคำขอของแต่ละหน่วยงาน"
        context={<ProjectContext />}
        actions={
          canCreateRequisition(role) && project ? (
            <button type="button" className={btn('primary')} onClick={() => setCreateOpen(true)}>
              ส่งใบเบิก
            </button>
          ) : undefined
        }
      />

      {projectsError ? (
        <ErrorState
          className="mt-5"
          message={errorMessage(projectsError, 'โหลดโครงการไม่สำเร็จ')}
          onRetry={() => void refetchProjects()}
        />
      ) : noProjects ? (
        <section className={`${PANEL} mt-5`} aria-label="ใบเบิกวัสดุ">
          <div className={PANEL_BODY}>
            <EmptyState title="ยังไม่มีโครงการ" text="รอออฟฟิศสร้างโครงการแรก" />
          </div>
        </section>
      ) : pageQuery.error ? (
        <ErrorState
          className="mt-5"
          message={errorMessage(pageQuery.error, 'โหลดใบเบิกไม่สำเร็จ')}
          onRetry={() => void pageQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-[minmax(360px,420px)_minmax(0,1fr)] items-start gap-6 max-split:grid-cols-1">
          <RequisitionQueue
            items={page?.items ?? []}
            total={total}
            counts={page?.counts}
            filter={filter}
            search={search}
            activeId={active?.id ?? null}
            loading={pageQuery.isLoading}
            refreshing={refreshing}
            loadingMore={growing}
            hasMore={hasMore}
            capped={capped}
            hiddenOnMobile={mobileOpen}
            canSeePrice={seePrice}
            onFilterChange={changeFilter}
            onSearchChange={changeSearch}
            onSelect={(id) => select(id)}
            onLoadMore={() => setLimit((size) => Math.min(size + PAGE_SIZE, MAX_ROWS))}
          />

          <RequisitionDetail
            active={active}
            project={activeProject}
            activeTask={activeTask}
            role={role}
            canSeePrice={seePrice}
            loading={pageQuery.isLoading || detailQuery.isLoading}
            mobileOpen={mobileOpen}
            onBack={() => select(null)}
            onAction={(kind, req) => openConfirm({ kind, req })}
          />
        </div>
      )}

      <RequisitionConfirmDialog
        confirm={confirm}
        project={activeProject}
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
