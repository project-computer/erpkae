import { useId, useState, type FormEvent } from 'react';
import { FIELD, FIELD_LABEL, FIELD_QTY, FORM_GRID, FORM_PREVIEW, INPUT, PREVIEW_WARN } from '@/shared/components/form/styles';
import { Dialog, useDialogLock } from '@/shared/components/ui/Dialog';
import {
  MODAL_ACTIONS,
  MODAL_CARD_FORM,
  MODAL_DESC,
  MODAL_HEAD,
  MODAL_TITLE,
  MONO,
  btn,
} from '@/shared/components/ui/styles';
import { useNotify } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { qtyText } from '@/shared/utils/format';
import { useReceiveInventory } from '../hooks/useInventory';
import type { InventoryItem } from '../types';

type Props = {
  /** The material to receive; null keeps the dialog closed. */
  item: InventoryItem | null;
  onClose: () => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean for each material. */
export function ReceiveStockDialog({ item, onClose }: Props) {
  const titleId = useId();
  return (
    <Dialog open={item !== null} onClose={onClose} labelledBy={titleId} variant="form">
      {item && <ReceiveStockForm key={item.id} item={item} titleId={titleId} onClose={onClose} />}
    </Dialog>
  );
}

function ReceiveStockForm({
  item,
  titleId,
  onClose,
}: {
  item: InventoryItem;
  titleId: string;
  onClose: () => void;
}) {
  const [qty, setQty] = useState('');
  const [error, setError] = useState<string | null>(null);
  const receive = useReceiveInventory();
  useDialogLock(receive.isPending);
  const notify = useNotify();

  const qtyNum = Number(qty);
  const invalid = !Number.isInteger(qtyNum) || qtyNum <= 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    setError(null);
    try {
      await receive.mutateAsync({ id: item.id, qty: qtyNum });
      notify('รับเข้าคลังแล้ว');
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'บันทึกไม่สำเร็จ'));
    }
  };

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleSubmit(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          รับเข้าคลัง
        </h2>
      </div>
      <div className={FORM_GRID}>
        <p className={`${MODAL_DESC} -mt-1 font-sans text-ink [overflow-wrap:anywhere]`}>{item.name}</p>
        <label className={`${FIELD} ${FIELD_QTY}`}>
          <span className={FIELD_LABEL}>จำนวนที่รับเข้า</span>
          <input
            className={INPUT}
            type="number"
            name="qty"
            min={1}
            step={1}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            required
            autoFocus
          />
        </label>
        <div className={FORM_PREVIEW}>
          <span>คงเหลือตอนนี้</span>
          <span className={`${MONO} text-small font-semibold text-ink`}>{qtyText(item.stock, item.unit)}</span>
          <span>หลังรับเข้า</span>
          <span className={`${MONO} text-small font-semibold text-ink`}>
            {invalid ? '–' : qtyText(item.stock + qtyNum, item.unit)}
          </span>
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
        <button type="submit" className={btn('primary')} disabled={receive.isPending || invalid}>
          {receive.isPending ? 'กำลังบันทึก…' : 'รับเข้าคลัง'}
        </button>
      </div>
    </form>
  );
}
