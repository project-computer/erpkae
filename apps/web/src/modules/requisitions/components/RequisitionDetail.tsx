import type { Role } from '@/modules/auth';
import type { Project, Task } from '@/modules/budget';
import { LOW_STOCK } from '@/modules/inventory';
import { Icon } from '@/shared/components/ui/Icon';
import { Meter } from '@/shared/components/ui/Meter';
import {
  MONO,
  PANEL,
  SK_BLOCK,
  SK_LINE,
  SK_WIDTH,
  STATUS_MARK,
  STATUS_TONE,
  btn,
} from '@/shared/components/ui/styles';
import { money, moneyOrDash, num, percent, qtyText, timeText } from '@/shared/utils/format';
import { canIssueRequisition, canReviewRequisition } from '../permissions';
import type { Requisition, RequisitionAction } from '../types';
import { StatusPill } from './StatusPill';
import { WorkflowSteps } from './WorkflowSteps';

type Props = {
  active: Requisition | null;
  /** The project this requisition belongs to; supplies the task budget context. */
  project?: Project;
  activeTask?: Task;
  role: Role;
  canSeePrice: boolean;
  loading: boolean;
  mobileOpen: boolean;
  onBack: () => void;
  onAction: (kind: RequisitionAction, req: Requisition) => void;
};

/** A "when, by whom" cell of the metadata grid; absent until that step has happened. */
function ActedAt({ label, at, by }: { label: string; at: string | null; by: string | null }) {
  if (!at) return null;
  return (
    <div className="min-w-0">
      <dt className="text-caption text-sub">{label}</dt>
      <dd className="mt-0.5 text-small [overflow-wrap:anywhere]">{timeText(at)}</dd>
      {by && <dd className="mt-px text-caption text-sub [overflow-wrap:anywhere]">{by}</dd>}
    </div>
  );
}

/** Right-hand detail pane for the selected requisition, including role actions and context. */
export function RequisitionDetail({
  active,
  project,
  activeTask,
  role,
  canSeePrice,
  loading,
  mobileOpen,
  onBack,
  onAction,
}: Props) {
  const canApprove =
    active !== null && canReviewRequisition(role) && active.status === 'pending_admin';
  const canIssue =
    active !== null && canIssueRequisition(role) && active.status === 'pending_warehouse';

  return (
    <section
      className={`${PANEL} p-6 max-lg:p-5 lg:sticky lg:top-[calc(var(--topbar-h)+24px)] lg:min-h-[calc(100dvh-var(--topbar-h)-210px)] ${mobileOpen ? '' : 'max-lg:hidden'}`}
      aria-label="รายละเอียดใบเบิก"
    >
      <button
        type="button"
        className={`${btn('ghost', 'sm')} mb-4 lg:hidden`}
        onClick={onBack}
      >
        <Icon name="back" size={14} />
        กลับคิว
      </button>

      {loading ? (
        <div aria-hidden="true">
          <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
          <span className={`${SK_LINE} ${SK_WIDTH.w70}`} />
          <span className={SK_BLOCK} />
        </div>
      ) : active ? (
        <div className="animate-detail" key={active.id}>
          <header className="mb-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div
                className="inline-flex items-center rounded-pill border border-line bg-canvas px-2 py-0.5 font-mono text-[11px] text-sub"
                title={active.id}
              >
                #{active.id.replace(/^r_/, '').slice(0, 8).toUpperCase()}
              </div>
              <h2 className="mt-2 text-[22px] leading-tight font-bold tracking-[-0.02em] text-balance">
                {active.itemName}
              </h2>
            </div>
            <StatusPill status={active.status} />
          </header>

          <WorkflowSteps status={active.status} />

          <dl className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-x-6 gap-y-4 rounded-[12px] border border-line bg-canvas px-4 py-4">
            <div className="min-w-0">
              <dt className="text-caption text-sub">โครงการ</dt>
              <dd className="mt-0.5 text-small [overflow-wrap:anywhere]">
                {project?.name ?? '–'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-caption text-sub">หมวดงาน</dt>
              <dd className="mt-0.5 text-small [overflow-wrap:anywhere]">{active.taskName}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-caption text-sub">จำนวน</dt>
              <dd className={`${MONO} mt-0.5 text-small [overflow-wrap:anywhere]`}>
                {qtyText(active.qty, active.unit)}
              </dd>
            </div>
            {canSeePrice && (
              <div className="min-w-0">
                <dt className="text-caption text-sub">ราคา/หน่วย (ณ วันเบิก)</dt>
                <dd className={`${MONO} mt-0.5 text-small [overflow-wrap:anywhere]`}>
                  {moneyOrDash(active.snapshotPriceSatang)}
                </dd>
              </div>
            )}
            {canSeePrice && (
              <div className="min-w-0">
                <dt className="text-caption text-sub">มูลค่าใบเบิก</dt>
                <dd className={`${MONO} mt-0.5 text-small font-semibold [overflow-wrap:anywhere]`}>
                  {moneyOrDash(active.totalCostSatang)}
                </dd>
              </div>
            )}
            <ActedAt label="ยื่นเมื่อ" at={active.createdAt} by={active.createdByName} />
            <ActedAt label="อนุมัติเมื่อ" at={active.approvedAt} by={active.approvedByName} />
            <ActedAt label="ปฏิเสธเมื่อ" at={active.rejectedAt} by={active.rejectedByName} />
            <ActedAt label="จ่ายเมื่อ" at={active.issuedAt} by={active.issuedByName} />
          </dl>

          <div className="mb-5 flex flex-wrap items-center gap-2 empty:hidden">
            {canApprove && (
              <>
                <button
                  type="button"
                  className={btn('primary')}
                  onClick={() => onAction('approve', active)}
                >
                  อนุมัติ ส่งต่อไปคลัง
                </button>
                <button
                  type="button"
                  className={btn('quiet-danger')}
                  onClick={() => onAction('reject', active)}
                >
                  ปฏิเสธใบเบิก
                </button>
              </>
            )}
            {canIssue && (
              <button
                type="button"
                className={btn('positive')}
                onClick={() => onAction('issue', active)}
              >
                ยืนยันจ่ายของ
              </button>
            )}
          </div>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-x-8 gap-y-5 border-t border-line pt-5 max-mobile:gap-y-4">
            <section className="min-w-0" aria-label="สต็อกของวัสดุนี้">
              <h3 className="text-label font-medium text-sub">สต็อกในคลัง</h3>
              <p className="mt-2 flex items-baseline gap-1.5">
                <span className={`${MONO} text-display leading-none font-semibold`}>
                  {num(active.itemStock)}
                </span>
                <span className="text-small text-sub">{active.unit}</span>
              </p>
              <p className="mt-2 flex items-center gap-[5px] text-caption font-semibold text-ink">
                <span
                  className={`${STATUS_MARK} ${
                    active.itemStock <= LOW_STOCK ? STATUS_TONE.danger : STATUS_TONE.success
                  }`}
                  aria-hidden="true"
                >
                  {active.itemStock <= LOW_STOCK ? '!' : '✓'}
                </span>
                {active.itemStock <= LOW_STOCK ? 'สต็อกต่ำ' : 'พร้อมจ่าย'}
              </p>
              {canSeePrice && active.itemUnitPriceSatang !== null && (
                <p className="mt-2 text-caption text-sub [overflow-wrap:anywhere]">
                  ราคาทุน {money(active.itemUnitPriceSatang)}/{active.unit}
                </p>
              )}
            </section>

            {activeTask && role !== 'warehouse' && (
              <section className="min-w-0" aria-label="งบของหมวดงานนี้">
                <h3 className="text-label font-medium text-sub">งบหมวดงาน</h3>
                <p className="mt-1 text-small [overflow-wrap:anywhere]">{activeTask.name}</p>
                {canSeePrice && activeTask.actualCostSatang !== null && activeTask.budgetSatang !== null && (
                  <>
                    <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-caption text-sub">
                      <span>ใช้ไป {percent(activeTask.actualCostSatang, activeTask.budgetSatang)}%</span>
                      <span className={MONO}>
                        {money(activeTask.actualCostSatang)} / {money(activeTask.budgetSatang)}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <Meter
                        small
                        percent={percent(activeTask.actualCostSatang, activeTask.budgetSatang)}
                        over={activeTask.actualCostSatang > activeTask.budgetSatang}
                        label={`ใช้งบ ${percent(activeTask.actualCostSatang, activeTask.budgetSatang)}%`}
                      />
                    </div>
                  </>
                )}
                <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-line pt-2.5 text-caption">
                  <span className="text-sub">คงเหลือ</span>
                  <span
                    className={`${MONO} ${
                      activeTask.remainingBudgetSatang < 0 ? 'text-danger' : 'text-ink'
                    }`}
                  >
                    {money(activeTask.remainingBudgetSatang)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-4 text-caption">
                  <span className="text-sub">ความคืบหน้า</span>
                  <span className={`${MONO} text-ink`}>{activeTask.progress}%</span>
                </div>
              </section>
            )}
          </div>
        </div>
      ) : (
        <div className="flex min-h-[340px] flex-col items-center justify-center gap-2 p-8 text-center">
          <span
            className="mb-2 grid h-12 w-12 place-items-center rounded-[14px] bg-raised text-sub"
            aria-hidden="true"
          >
            <Icon name="requisitions" size={22} />
          </span>
          <p className="text-sm font-semibold text-ink">เลือกใบเบิกจากคิวเพื่อดูรายละเอียด</p>
          <p className="max-w-[320px] text-caption text-sub text-balance">
            กดรายการในคิวเพื่อตรวจสอบสถานะ งบประมาณของหมวดงาน และดำเนินการถัดไป
          </p>
        </div>
      )}
    </section>
  );
}
