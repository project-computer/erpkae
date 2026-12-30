import { useId, useState, type FormEvent } from 'react';
import {
  FIELD,
  FIELD_LABEL,
  FIELD_QTY,
  FIELD_ROW,
  FIELD_ROW_ITEM,
  FORM_GRID,
  INPUT,
  PREVIEW_WARN,
} from '@/shared/components/form/styles';
import { Dialog, useDialogLock } from '@/shared/components/ui/Dialog';
import {
  MODAL_ACTIONS,
  MODAL_CARD_FORM,
  MODAL_HEAD,
  MODAL_TITLE,
  btn,
} from '@/shared/components/ui/styles';
import { useNotify } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { bahtToSatang } from '@/shared/utils/format';
import { useAddTask } from '../hooks/useProjects';

type Props = {
  open: boolean;
  projectId?: string;
  onClose: () => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean on every open. */
export function AddTaskDialog({ open, projectId, onClose }: Props) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} variant="form">
      {open && projectId && (
        <AddTaskForm titleId={titleId} projectId={projectId} onClose={onClose} />
      )}
    </Dialog>
  );
}

function AddTaskForm({
  titleId,
  projectId,
  onClose,
}: {
  titleId: string;
  projectId: string;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [days, setDays] = useState('');
  const [error, setError] = useState<string | null>(null);
  const addTask = useAddTask();
  useDialogLock(addTask.isPending);
  const notify = useNotify();

  // Typed in baht; the API takes integer satang.
  const budgetSatang = bahtToSatang(budget);
  const invalidBudget = budgetSatang === null || budgetSatang <= 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || budgetSatang === null || budgetSatang <= 0) return;
    setError(null);
    try {
      await addTask.mutateAsync({
        projectId,
        name: name.trim(),
        budgetSatang,
        durationDays: days ? Number(days) : undefined,
      });
      notify('เพิ่มหมวดงานแล้ว');
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'บันทึกไม่สำเร็จ'));
    }
  };

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleSubmit(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          เพิ่มหมวดงาน
        </h2>
      </div>
      <div className={FORM_GRID}>
        <label className={FIELD}>
          <span className={FIELD_LABEL}>ชื่อหมวดงาน</span>
          <input
            className={INPUT}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <div className={FIELD_ROW}>
          <label className={`${FIELD} ${FIELD_ROW_ITEM}`}>
            <span className={FIELD_LABEL}>งบประมาณ (บาท)</span>
            <input
              className={INPUT}
              type="number"
              min={0.01}
              step={0.01}
              inputMode="decimal"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              required
            />
          </label>
          <label className={`${FIELD} ${FIELD_ROW_ITEM} ${FIELD_QTY}`}>
            <span className={FIELD_LABEL}>ระยะเวลา (วัน)</span>
            <input
              className={INPUT}
              type="number"
              min={1}
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </label>
        </div>
      </div>
      {error && <p className={PREVIEW_WARN}>{error}</p>}
      <div className={MODAL_ACTIONS}>
        <button type="button" className={btn('secondary')} onClick={onClose}>
          ยกเลิก
        </button>
        <button
          type="submit"
          className={btn('primary')}
          disabled={addTask.isPending || !name.trim() || invalidBudget}
        >
          {addTask.isPending ? 'กำลังบันทึก…' : 'เพิ่มหมวดงาน'}
        </button>
      </div>
    </form>
  );
}
