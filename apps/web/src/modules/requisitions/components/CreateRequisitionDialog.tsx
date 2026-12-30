import { useEffect, useId, useState, type FormEvent } from 'react';
import type { Project } from '@/modules/budget';
import type { InventoryItem } from '@/modules/inventory';
import {
  FIELD,
  FIELD_LABEL,
  FIELD_QTY,
  FORM_GRID,
  FORM_PREVIEW,
  INPUT,
  PREVIEW_WARN,
} from '@/shared/components/form/styles';
import { Dialog, useDialogLock } from '@/shared/components/ui/Dialog';
import { Select } from '@/shared/components/ui/Select';
import {
  MODAL_ACTIONS,
  MODAL_CARD_FORM,
  MODAL_HEAD,
  MODAL_TITLE,
  MONO,
  btn,
} from '@/shared/components/ui/styles';
import { useNotify } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { qtyText } from '@/shared/utils/format';
import { useCreateRequisition } from '../hooks/useRequisitions';

type Props = {
  open: boolean;
  project?: Project;
  /** Materials offered for request; only priced ones can be requisitioned. */
  inventory: InventoryItem[];
  onClose: () => void;
  onCreated: (id: string) => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean on every open. */
export function CreateRequisitionDialog({ open, project, inventory, onClose, onCreated }: Props) {
  const titleId = useId();
  // A material without a price cannot be requisitioned; office sets the price first.
  const priced = inventory.filter((item) => item.priced);
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} variant="form">
      {open && (
        <CreateRequisitionForm
          titleId={titleId}
          project={project}
          inventory={priced}
          onClose={onClose}
          onCreated={onCreated}
        />
      )}
    </Dialog>
  );
}

function CreateRequisitionForm({
  titleId,
  project,
  inventory,
  onClose,
  onCreated,
}: {
  titleId: string;
  project?: Project;
  inventory: InventoryItem[];
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const [taskId, setTaskId] = useState(project?.tasks[0]?.id ?? '');
  const [itemId, setItemId] = useState(inventory[0]?.id ?? '');
  const [qty, setQty] = useState('10');
  const [error, setError] = useState<string | null>(null);
  const taskLabelId = useId();
  const itemLabelId = useId();
  const createRequisition = useCreateRequisition();
  useDialogLock(createRequisition.isPending);
  const notify = useNotify();

  // The stock list can arrive after the form opens: fall back to the first material once it does.
  useEffect(() => {
    if (!inventory.some((item) => item.id === itemId)) setItemId(inventory[0]?.id ?? '');
  }, [inventory, itemId]);

  const reqItem = inventory.find((i) => i.id === itemId);
  const qtyNum = Number(qty) || 0;
  const stockShort = reqItem ? qtyNum > reqItem.stock : true;

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!project || !taskId || !itemId || qtyNum <= 0 || stockShort) return;
    setError(null);
    try {
      const created = await createRequisition.mutateAsync({
        projectId: project.id,
        taskId,
        itemId,
        qty: qtyNum,
      });
      notify('ส่งใบเบิกแล้ว');
      onCreated(created.id);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'ดำเนินการไม่สำเร็จ'));
    }
  };

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleCreate(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          ส่งใบเบิกวัสดุ
        </h2>
      </div>
      <div className={FORM_GRID}>
        <div className={FIELD}>
          <span id={taskLabelId} className={FIELD_LABEL}>
            หมวดงาน
          </span>
          <Select
            name="taskId"
            labelledBy={taskLabelId}
            value={taskId}
            onChange={setTaskId}
            options={(project?.tasks ?? []).map((t) => ({ value: t.id, label: t.name }))}
          />
        </div>
        <div className={FIELD}>
          <span id={itemLabelId} className={FIELD_LABEL}>
            วัสดุ
          </span>
          <Select
            name="itemId"
            labelledBy={itemLabelId}
            value={itemId}
            onChange={setItemId}
            options={inventory.map((i) => ({
              value: i.id,
              label: `${i.name} · คงเหลือ ${i.stock} ${i.unit}`,
            }))}
          />
        </div>
        <label className={`${FIELD} ${FIELD_QTY}`}>
          <span className={FIELD_LABEL}>จำนวน</span>
          <input
            className={INPUT}
            type="number"
            name="qty"
            min={1}
            required
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </label>
        <div className={FORM_PREVIEW}>
          <span>สต็อกคงเหลือ</span>
          <span className={`${MONO} text-small font-semibold text-ink`}>
            {reqItem ? qtyText(reqItem.stock, reqItem.unit) : '–'}
          </span>
          <span>ขอเบิก</span>
          <span className={`${MONO} text-small font-semibold text-ink`}>
            {qtyNum > 0 ? qtyText(qtyNum, reqItem?.unit ?? '') : '–'}
          </span>
          {stockShort && <span className={PREVIEW_WARN}>สต็อกไม่พอสำหรับจำนวนนี้</span>}
        </div>
        {error && (
          <p className={PREVIEW_WARN} role="alert">
            {error}
          </p>
        )}
      </div>
      <div className={MODAL_ACTIONS}>
        <button type="button" className={btn('secondary')} onClick={onClose}>
          ยกเลิก
        </button>
        <button
          type="submit"
          className={btn('primary')}
          disabled={createRequisition.isPending || stockShort || !taskId || !itemId}
        >
          {createRequisition.isPending ? 'กำลังส่ง…' : 'ส่งใบเบิก'}
        </button>
      </div>
    </form>
  );
}
