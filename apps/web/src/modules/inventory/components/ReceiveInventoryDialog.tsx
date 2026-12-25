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
import { Dialog } from '@/shared/components/ui/Dialog';
import {
  MODAL_ACTIONS,
  MODAL_CARD_FORM,
  MODAL_HEAD,
  MODAL_TITLE,
  btn,
} from '@/shared/components/ui/styles';
import { useToast } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { useAddInventory } from '../hooks/useInventory';

type Props = {
  open: boolean;
  onClose: () => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean on every open. */
export function ReceiveInventoryDialog({ open, onClose }: Props) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} variant="form">
      {open && <ReceiveInventoryForm titleId={titleId} onClose={onClose} />}
    </Dialog>
  );
}

function ReceiveInventoryForm({ titleId, onClose }: { titleId: string; onClose: () => void }) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);
  const addInventory = useAddInventory();
  const { notify } = useToast();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !unit.trim() || Number(price) <= 0) return;
    setError(null);
    try {
      await addInventory.mutateAsync({
        name: name.trim(),
        unit: unit.trim(),
        stock: Number(stock) || 0,
        unitPrice: Number(price),
      });
      notify('รับวัสดุเข้าคลังแล้ว');
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'บันทึกไม่สำเร็จ'));
    }
  };

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleSubmit(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          รับวัสดุเข้าคลัง
        </h2>
      </div>
      <div className={FORM_GRID}>
        <label className={FIELD}>
          <span className={FIELD_LABEL}>ชื่อวัสดุ</span>
          <input
            className={INPUT}
            name="name"
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <div className={FIELD_ROW}>
          <label className={`${FIELD} ${FIELD_ROW_ITEM}`}>
            <span className={FIELD_LABEL}>หน่วย</span>
            <input
              className={INPUT}
              name="unit"
              autoComplete="off"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="เช่น ถุง, เส้น, คิว"
              required
            />
          </label>
          <label className={`${FIELD} ${FIELD_ROW_ITEM} ${FIELD_QTY}`}>
            <span className={FIELD_LABEL}>จำนวนรับเข้า</span>
            <input
              className={INPUT}
              type="number"
              name="stock"
              min={0}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
            />
          </label>
          <label className={`${FIELD} ${FIELD_ROW_ITEM} ${FIELD_QTY}`}>
            <span className={FIELD_LABEL}>ราคา/หน่วย</span>
            <input
              className={INPUT}
              type="number"
              name="unitPrice"
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </label>
        </div>
      </div>
      {error && <p className={PREVIEW_WARN}>{error}</p>}
      <div className={MODAL_ACTIONS}>
        <button type="button" className={btn('secondary')} onClick={onClose}>
          ยกเลิก
        </button>
        <button type="submit" className={btn('primary')} disabled={addInventory.isPending}>
          {addInventory.isPending ? 'กำลังบันทึก…' : 'รับเข้าคลัง'}
        </button>
      </div>
    </form>
  );
}
