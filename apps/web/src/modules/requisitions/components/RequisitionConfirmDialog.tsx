import type { Project } from '@/modules/budget';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import {
  CONFIRM_ROW,
  CONFIRM_ROWS,
  MODAL_DESC,
  MONO,
} from '@/shared/components/ui/styles';
import { PREVIEW_WARN } from '@/shared/components/form/styles';
import { money, moneyOrDash, num, qtyText } from '@/shared/utils/format';
import type { Requisition, RequisitionAction } from '../types';

export type ConfirmState = { kind: RequisitionAction; req: Requisition };

type Props = {
  confirm: ConfirmState | null;
  /** The project the requisition belongs to; supplies the task budget that issuing will change. */
  project?: Project;
  canSeePrice: boolean;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Approval/issue confirmation with explicit stock and budget consequences. */
export function RequisitionConfirmDialog({
  confirm,
  project,
  canSeePrice,
  busy,
  error,
  onConfirm,
  onCancel,
}: Props) {
  // Stock comes with the requisition itself, so it is the figure the API will check against.
  const confirmTask = project?.tasks.find((t) => t.id === confirm?.req.taskId);
  const stockAfter = (confirm?.req.itemStock ?? 0) - (confirm?.req.qty ?? 0);
  const budgetAfter =
    confirmTask && confirm?.req.totalCostSatang != null
      ? confirmTask.remainingBudgetSatang - confirm.req.totalCostSatang
      : null;

  const confirmMeta =
    confirm?.kind === 'approve'
      ? { title: 'อนุมัติใบเบิก', label: 'อนุมัติใบเบิก', tone: 'primary' as const }
      : confirm?.kind === 'reject'
        ? { title: 'ปฏิเสธใบเบิก', label: 'ยืนยันปฏิเสธ', tone: 'danger' as const }
        : { title: 'ยืนยันจ่ายของ', label: 'จ่ายของ & ตัดสต็อก', tone: 'positive' as const };

  return (
    <ConfirmDialog
      open={confirm !== null}
      title={confirmMeta.title}
      confirmLabel={confirmMeta.label}
      tone={confirmMeta.tone}
      pending={busy}
      confirmDisabled={confirm?.kind === 'issue' && stockAfter < 0}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      {confirm && (
        <>
          {confirm.kind === 'issue' && (
            <p className={MODAL_DESC}>สต็อกและต้นทุนโครงการจะอัปเดตทันทีหลังยืนยัน</p>
          )}
          {confirm.kind === 'reject' && (
            <p className={MODAL_DESC}>ใบเบิกจะปิดถาวรและเบิกต่อไม่ได้</p>
          )}
          <div className={CONFIRM_ROWS}>
            <div className={CONFIRM_ROW}>
              <span className="text-sub">วัสดุ</span>
              <span className="text-right font-semibold tabular-nums">
                {confirm.req.itemName}
              </span>
            </div>
            <div className={CONFIRM_ROW}>
              <span className="text-sub">จำนวน</span>
              <span className="text-right font-semibold tabular-nums">
                {qtyText(confirm.req.qty, confirm.req.unit)}
              </span>
            </div>
            {canSeePrice && (
              <div className={CONFIRM_ROW}>
                <span className="text-sub">มูลค่า</span>
                <span className={`${MONO} text-right font-semibold`}>
                  {moneyOrDash(confirm.req.totalCostSatang)}
                </span>
              </div>
            )}
            {confirm.kind === 'approve' && (
              <div className={CONFIRM_ROW}>
                <span className="text-sub">สถานะถัดไป</span>
                <span className="text-right font-semibold tabular-nums">รอคลังจ่ายของ</span>
              </div>
            )}
            {confirm.kind === 'issue' && (
              <>
                <div className={CONFIRM_ROW}>
                  <span className="text-sub">สต็อกคงเหลือหลังจ่าย</span>
                  <span
                    className={`${MONO} text-right font-semibold ${
                      stockAfter < 0 ? 'text-danger' : ''
                    }`}
                  >
                    {num(stockAfter)} {confirm.req.unit}
                  </span>
                </div>
                {canSeePrice && budgetAfter !== null && (
                  <div className={CONFIRM_ROW}>
                    <span className="text-sub">งบหมวดงานหลังจ่าย</span>
                    <span
                      className={`${MONO} text-right font-semibold ${
                        budgetAfter < 0 ? 'text-danger' : ''
                      }`}
                    >
                      {money(budgetAfter)}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
          {confirm.kind === 'issue' && stockAfter < 0 && (
            <p className={PREVIEW_WARN}>สต็อกในคลังไม่พอสำหรับจำนวนนี้</p>
          )}
          {error && <p className={PREVIEW_WARN}>{error}</p>}
        </>
      )}
    </ConfirmDialog>
  );
}
