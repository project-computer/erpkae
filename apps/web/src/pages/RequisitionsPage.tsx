import { useId, useMemo, useState, type FormEvent } from 'react';
import { api } from '../api';
import { Dialog } from '../components/Dialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { Meter } from '../components/Meter';
import { PageHeader } from '../components/PageHeader';
import { StatusPill } from '../components/StatusPill';
import { WorkflowSteps } from '../components/WorkflowSteps';
import { daysText, money, num, percent, qtyText, timeText } from '../lib/format';
import type { InventoryItem, Project, ReqStatus, Requisition, Role } from '../types';

type Filter = 'all' | ReqStatus | 'closed';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'pending_admin', label: 'รออนุมัติ' },
  { id: 'pending_warehouse', label: 'รอจ่ายของ' },
  { id: 'closed', label: 'ปิดแล้ว' },
];

type ConfirmState = { kind: 'approve' | 'reject' | 'issue'; req: Requisition };

type Props = {
  project?: Project;
  inventory: InventoryItem[];
  requisitions: Requisition[];
  role: Role;
  canSeePrice: boolean;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  loading: boolean;
  busy: boolean;
  run: <T>(task: () => Promise<T>) => Promise<T | null>;
  notify: (message: string, tone?: 'success' | 'danger') => void;
  error: string | null;
  clearError: () => void;
};

export function RequisitionsPage({
  project,
  inventory,
  requisitions,
  role,
  canSeePrice,
  selectedId,
  onSelect,
  loading,
  busy,
  run,
  notify,
  error,
  clearError,
}: Props) {
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [taskId, setTaskId] = useState('');
  const [itemId, setItemId] = useState('');
  const [qty, setQty] = useState('10');
  const createTitleId = useId();

  const counts = useMemo(() => {
    const c: Record<Filter, number> = {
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

  const canApprove = active !== null && role === 'admin' && active.status === 'pending_admin';
  const canIssue =
    active !== null && role === 'warehouse' && active.status === 'pending_warehouse';
  const noAction =
    active !== null &&
    ((role === 'admin' && active.status !== 'pending_admin') ||
      (role === 'warehouse' && active.status !== 'pending_warehouse'));

  const confirmItem = inventory.find((i) => i.id === confirm?.req.itemId);
  const confirmTask = project?.tasks.find((t) => t.id === confirm?.req.taskId);
  const stockAfter = (confirmItem?.stock ?? 0) - (confirm?.req.qty ?? 0);
  const budgetAfter =
    (confirmTask?.budget ?? 0) - (confirmTask?.actualCost ?? 0) - (confirm?.req.totalCost ?? 0);

  const confirmMeta =
    confirm?.kind === 'approve'
      ? { title: 'อนุมัติใบเบิก', label: 'อนุมัติใบเบิก', tone: 'primary' as const }
      : confirm?.kind === 'reject'
        ? { title: 'ปฏิเสธใบเบิก', label: 'ยืนยันปฏิเสธ', tone: 'danger' as const }
        : { title: 'ยืนยันจ่ายของ', label: 'จ่ายของ & ตัดสต็อก', tone: 'positive' as const };

  const handleConfirm = async () => {
    if (!confirm) return;
    const { kind, req } = confirm;
    const result =
      kind === 'approve'
        ? await run(() => api.approve(req.id))
        : kind === 'reject'
          ? await run(() => api.reject(req.id))
          : await run(() => api.issue(req.id));
    if (result) {
      notify(
        kind === 'approve'
          ? 'อนุมัติใบเบิกแล้ว'
          : kind === 'reject'
            ? 'ปฏิเสธใบเบิกแล้ว'
            : 'จ่ายของแล้ว · ตัดสต็อกและต้นทุนโครงการอัปเดต'
      );
      setConfirm(null);
    }
  };

  const openCreate = () => {
    clearError();
    setTaskId(project?.tasks[0]?.id ?? '');
    setItemId(inventory[0]?.id ?? '');
    setQty('10');
    setCreateOpen(true);
  };

  const openConfirm = (state: ConfirmState) => {
    clearError();
    setConfirm(state);
  };

  const reqTask = project?.tasks.find((t) => t.id === taskId);
  const reqItem = inventory.find((i) => i.id === itemId);
  const qtyNum = Number(qty) || 0;
  const previewRemaining =
    (reqTask?.budget ?? 0) - (reqTask?.actualCost ?? 0) - (reqItem?.unitPrice ?? 0) * qtyNum;
  const stockShort = reqItem ? qtyNum > reqItem.stock : true;

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!project || !taskId || !itemId || qtyNum <= 0 || stockShort) return;
    const created = await run(() =>
      api.createRequisition({ projectId: project.id, taskId, itemId, qty: qtyNum })
    );
    if (created) {
      notify('ส่งใบเบิกแล้ว');
      onSelect(created.id);
      setCreateOpen(false);
    }
  };

  return (
    <>
      <PageHeader
        title="ใบเบิกวัสดุ"
        context={
          <>
            <span>{project?.name ?? 'โครงการ'}</span>
            <span className="context-sep">·</span>
            <span>{daysText(project?.remainingDays)}</span>
          </>
        }
        actions={
          role === 'engineer' ? (
            <button type="button" className="ui-press ui-focus btn btn-primary" onClick={openCreate}>
              ส่งใบเบิก
            </button>
          ) : undefined
        }
      />

      <div className="split">
        {/* ── Queue ─────────────────────────────────────────────── */}
        <section className={`panel ${mobileOpen ? 'max-lg:hidden' : ''}`} aria-label="คิวใบเบิก">
          <div className="panel-head">
            <h2 className="panel-title">คิวใบเบิก</h2>
            <div className="search">
              <Icon name="search" size={14} />
              <input
                className="input ui-field"
                type="search"
                name="q"
                autoComplete="off"
                placeholder="ค้นหา…"
                aria-label="ค้นหาใบเบิก"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="tabs" aria-label="กรองสถานะ">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className="ui-press ui-focus tab"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
                <span className="tab-count">{counts[f.id]}</span>
              </button>
            ))}
          </div>
          <ul className="queue">
            {loading && (
              <>
                {[0, 1, 2].map((i) => (
                  <li key={i} className="border-b border-line px-4 py-3" aria-hidden="true">
                    <span className="skeleton sk-line sk-w60" />
                    <span className="skeleton sk-line sk-w90" />
                    <span className="skeleton sk-line sk-w40" />
                  </li>
                ))}
              </>
            )}
            {!loading && filtered.length === 0 && (
              <li className="empty">ไม่มีใบเบิกในสถานะนี้</li>
            )}
            {filtered.map((req) => (
              <li key={req.id}>
                <button
                  type="button"
                  className={`ui-press ui-focus queue-row ${active?.id === req.id ? 'is-selected' : ''}`}
                  aria-current={active?.id === req.id ? 'true' : undefined}
                  onClick={() => onSelect(req.id)}
                >
                  <span className="queue-main">
                    <span className="queue-top">
                      <span className="queue-item">{req.itemName}</span>
                      <span className="queue-qty">{qtyText(req.qty, req.unit)}</span>
                    </span>
                    <span className="queue-sub">{req.taskName}</span>
                    <span className="queue-foot">
                      <StatusPill status={req.status} />
                      <span className="queue-time">{timeText(req.createdAt)}</span>
                    </span>
                  </span>
                  {canSeePrice && <span className="queue-cost">{money(req.totalCost)}</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Detail ────────────────────────────────────────────── */}
        <section
          className={`panel detail-panel ${mobileOpen ? '' : 'max-lg:hidden'}`}
          aria-label="รายละเอียดใบเบิก"
        >
          <button
            type="button"
            className="ui-press ui-focus btn btn-ghost btn-sm mb-3 lg:hidden"
            onClick={() => onSelect(null)}
          >
            <Icon name="back" size={14} />
            กลับคิว
          </button>

          {loading ? (
            <div aria-hidden="true">
              <span className="skeleton sk-line sk-w40" />
              <span className="skeleton sk-line sk-w70" />
              <span className="skeleton sk-block" />
            </div>
          ) : active ? (
            <div className="detail" key={active.id}>
              <header className="detail-head">
                <div>
                  <div className="detail-id" title={active.id}>
                    #{active.id.replace(/^r_/, '').slice(0, 8).toUpperCase()}
                  </div>
                  <h2 className="detail-title">{active.itemName}</h2>
                </div>
                <StatusPill status={active.status} />
              </header>

              <WorkflowSteps status={active.status} />

              <dl className="meta-grid">
                <div className="meta-cell">
                  <dt>โครงการ</dt>
                  <dd>{project?.name ?? '–'}</dd>
                </div>
                <div className="meta-cell">
                  <dt>หมวดงาน</dt>
                  <dd>{active.taskName}</dd>
                </div>
                <div className="meta-cell">
                  <dt>จำนวน</dt>
                  <dd className="mono">{qtyText(active.qty, active.unit)}</dd>
                </div>
                {canSeePrice && (
                  <div className="meta-cell">
                    <dt>ราคา/หน่วย (ณ วันเบิก)</dt>
                    <dd className="mono">{money(active.snapshotPrice)}</dd>
                  </div>
                )}
                {canSeePrice && (
                  <div className="meta-cell">
                    <dt>มูลค่าใบเบิก</dt>
                    <dd className="mono fig-lg">{money(active.totalCost)}</dd>
                  </div>
                )}
                <div className="meta-cell">
                  <dt>ยื่นเมื่อ</dt>
                  <dd>{timeText(active.createdAt)}</dd>
                </div>
              </dl>

              <div className="actions">
                {canApprove && (
                  <>
                    <button
                      type="button"
                      className="ui-press ui-focus btn btn-primary"
                      onClick={() => openConfirm({ kind: 'approve', req: active })}
                    >
                      อนุมัติ ส่งต่อไปคลัง
                    </button>
                    <button
                      type="button"
                      className="ui-press ui-focus btn btn-quiet-danger"
                      onClick={() => openConfirm({ kind: 'reject', req: active })}
                    >
                      ปฏิเสธใบเบิก
                    </button>
                  </>
                )}
                {canIssue && (
                  <button
                    type="button"
                    className="ui-press ui-focus btn btn-positive"
                    onClick={() => openConfirm({ kind: 'issue', req: active })}
                  >
                    ยืนยันจ่ายของ
                  </button>
                )}
                {noAction && <p className="muted-note">ไม่มีรายการที่ต้องดำเนินการกับใบเบิกนี้</p>}
              </div>

              <div className="detail-side">
                {activeItem && (
                  <section className="sub-card" aria-label="สต็อกของวัสดุนี้">
                    <h3 className="sub-title">สต็อกในคลัง</h3>
                    <p className="stock-figure">
                      <span className="mono stock-num">{num(activeItem.stock)}</span>
                      <span className="stock-unit">{activeItem.unit}</span>
                    </p>
                    <p className={`stock-note ${activeItem.stock <= 20 ? 'is-low' : ''}`}>
                      {activeItem.stock <= 20 ? 'สต็อกต่ำ' : 'พร้อมจ่าย'}
                    </p>
                    {canSeePrice && (
                      <p className="sub-line">
                        ราคาทุน {money(activeItem.unitPrice)}/{activeItem.unit}
                      </p>
                    )}
                  </section>
                )}

                {activeTask && (
                  <section className="sub-card" aria-label="งบของหมวดงานนี้">
                    <h3 className="sub-title">งบหมวดงาน</h3>
                    <p className="sub-line">{activeTask.name}</p>
                    <Meter
                      small
                      percent={percent(activeTask.actualCost, activeTask.budget)}
                      over={activeTask.actualCost > activeTask.budget}
                      label={`ใช้งบ ${percent(activeTask.actualCost, activeTask.budget)}%`}
                    />
                    <div className="sub-row">
                      <span>คงเหลือ</span>
                      <span
                        className={`mono ${activeTask.budget - activeTask.actualCost < 0 ? 'is-over' : ''}`}
                      >
                        {money(activeTask.budget - activeTask.actualCost)}
                      </span>
                    </div>
                    {canSeePrice && (
                      <div className="sub-row">
                        <span>ใช้ไป {percent(activeTask.actualCost, activeTask.budget)}%</span>
                        <span className="mono">
                          {money(activeTask.actualCost)} / {money(activeTask.budget)}
                        </span>
                      </div>
                    )}
                    <div className="sub-row">
                      <span>ความคืบหน้า</span>
                      <span className="mono">{activeTask.progress}%</span>
                    </div>
                  </section>
                )}
              </div>
            </div>
          ) : (
            <div className="detail-empty">เลือกใบเบิกจากคิวเพื่อดูรายละเอียด</div>
          )}
        </section>
      </div>

      {/* ── Confirm dialogs ────────────────────────────────────── */}
      <ConfirmDialog
        open={confirm !== null}
        title={confirmMeta.title}
        confirmLabel={confirmMeta.label}
        tone={confirmMeta.tone}
        pending={busy}
        confirmDisabled={confirm?.kind === 'issue' && stockAfter < 0}
        onConfirm={() => void handleConfirm()}
        onCancel={() => setConfirm(null)}
      >
        {confirm && (
          <>
            {confirm.kind === 'issue' && (
              <p className="modal-desc">สต็อกและต้นทุนโครงการจะอัปเดตทันทีหลังยืนยัน</p>
            )}
            {confirm.kind === 'reject' && (
              <p className="modal-desc">ใบเบิกจะปิดถาวรและเบิกต่อไม่ได้</p>
            )}
            <div className="confirm-rows">
              <div className="confirm-row">
                <span className="confirm-key">วัสดุ</span>
                <span className="confirm-val">{confirm.req.itemName}</span>
              </div>
              <div className="confirm-row">
                <span className="confirm-key">จำนวน</span>
                <span className="confirm-val">{qtyText(confirm.req.qty, confirm.req.unit)}</span>
              </div>
              {canSeePrice && (
                <div className="confirm-row">
                  <span className="confirm-key">มูลค่า</span>
                  <span className="confirm-val mono">{money(confirm.req.totalCost)}</span>
                </div>
              )}
              {confirm.kind === 'approve' && (
                <div className="confirm-row">
                  <span className="confirm-key">สถานะถัดไป</span>
                  <span className="confirm-val">รอคลังจ่ายของ</span>
                </div>
              )}
              {confirm.kind === 'issue' && (
                <>
                  <div className="confirm-row">
                    <span className="confirm-key">สต็อกคงเหลือหลังจ่าย</span>
                    <span className={`confirm-val mono ${stockAfter < 0 ? 'is-over' : ''}`}>
                      {num(stockAfter)} {confirm.req.unit}
                    </span>
                  </div>
                  <div className="confirm-row">
                    <span className="confirm-key">งบหมวดงานหลังจ่าย</span>
                    <span className={`confirm-val mono ${budgetAfter < 0 ? 'is-over' : ''}`}>
                      {money(budgetAfter)}
                    </span>
                  </div>
                </>
              )}
            </div>
            {confirm.kind === 'issue' && stockAfter < 0 && (
              <p className="preview-warn">สต็อกในคลังไม่พอสำหรับจำนวนนี้</p>
            )}
            {error && <p className="preview-warn">{error}</p>}
          </>
        )}
      </ConfirmDialog>

      {/* ── Create requisition ────────────────────────────────── */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        labelledBy={createTitleId}
        variant="form"
      >
        <form className="modal-card" onSubmit={(e) => void handleCreate(e)}>
          <div className="modal-head">
            <h2 id={createTitleId} className="modal-title">
              ส่งใบเบิกวัสดุ
            </h2>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">หมวดงาน</span>
              <span className="select-wrap">
                <select
                  className="select ui-field"
                  name="taskId"
                  value={taskId}
                  onChange={(e) => setTaskId(e.target.value)}
                >
                  {project?.tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" size={14} className="select-chevron" />
              </span>
            </label>
            <label className="field">
              <span className="field-label">วัสดุ</span>
              <span className="select-wrap">
                <select
                  className="select ui-field"
                  name="itemId"
                  value={itemId}
                  onChange={(e) => setItemId(e.target.value)}
                >
                  {inventory.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} · คงเหลือ {i.stock} {i.unit}
                    </option>
                  ))}
                </select>
                <Icon name="chevron" size={14} className="select-chevron" />
              </span>
            </label>
            <label className="field field-qty">
              <span className="field-label">จำนวน</span>
              <input
                className="input ui-field"
                type="number"
                name="qty"
                min={1}
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </label>
            <div className="form-preview">
              <span>งบคงเหลือหลังเบิก</span>
              <span className={`mono ${previewRemaining < 0 ? 'is-over' : ''}`}>
                {money(previewRemaining)}
              </span>
              {previewRemaining < 0 && (
                <span className="preview-warn">เกินงบหมวดงาน · จะส่งให้ผู้บริหารอนุมัติก่อน</span>
              )}
              {stockShort && <span className="preview-warn">สต็อกไม่พอสำหรับจำนวนนี้</span>}
            </div>
            {error && <p className="preview-warn">{error}</p>}
          </div>
          <div className="modal-actions">
            <button
              type="button"
              className="ui-press ui-focus btn btn-secondary"
              onClick={() => setCreateOpen(false)}
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="ui-press ui-focus btn btn-primary"
              disabled={busy || stockShort}
            >
              {busy ? 'กำลังส่ง…' : 'ส่งใบเบิก'}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
