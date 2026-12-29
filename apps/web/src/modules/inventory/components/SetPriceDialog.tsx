import { useId, useState, type FormEvent } from 'react';
import { FIELD, FIELD_LABEL, FIELD_QTY, FORM_GRID, FORM_PREVIEW, INPUT, PREVIEW_WARN } from '@/shared/components/form/styles';
import { Dialog } from '@/shared/components/ui/Dialog';
import {
  MODAL_ACTIONS,
  MODAL_CARD_FORM,
  MODAL_DESC,
  MODAL_HEAD,
  MODAL_TITLE,
  MONO,
  btn,
} from '@/shared/components/ui/styles';
import { useToast } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { money, qtyText } from '@/shared/utils/format';
import { useSetInventoryPrice } from '../hooks/useInventory';
import type { InventoryItem } from '../types';

type Props = {
  /** The material to price; null keeps the dialog closed. */
  item: InventoryItem | null;
  onClose: () => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean for each material. */
export function SetPriceDialog({ item, onClose }: Props) {
  const titleId = useId();
  return (
    <Dialog open={item !== null} onClose={onClose} labelledBy={titleId} variant="form">
      {item && <SetPriceForm key={item.id} item={item} titleId={titleId} onClose={onClose} />}
    </Dialog>
  );
}

function SetPriceForm({
  item,
  titleId,
  onClose,
}: {
  item: InventoryItem;
  titleId: string;
  onClose: () => void;
}) {
  const [price, setPrice] = useState(item.unitPrice !== null ? String(item.unitPrice) : '');
  const [error, setError] = useState<string | null>(null);
  const savePrice = useSetInventoryPrice();
  const { notify } = useToast();

  const priceNum = Number(price);
  const invalid = !Number.isInteger(priceNum) || priceNum <= 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    setError(null);
    try {
      await savePrice.mutateAsync({ id: item.id, unitPrice: priceNum });
      notify('ตั้งราคาแล้ว');
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'บันทึกไม่สำเร็จ'));
    }
  };

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleSubmit(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          {item.priced ? 'แก้ราคาต่อหน่วย' : 'ตั้งราคาต่อหน่วย'}
        </h2>
      </div>
      <div className={FORM_GRID}>
        <p className={`${MODAL_DESC} -mt-1 font-sans text-ink [overflow-wrap:anywhere]`}>{item.name}</p>
        <label className={`${FIELD} ${FIELD_QTY}`}>
          <span className={FIELD_LABEL}>ราคา/หน่วย (บาท)</span>
          <input
            className={INPUT}
            type="number"
            name="unitPrice"
            min={1}
            step={1}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            autoFocus
          />
        </label>
        <div className={FORM_PREVIEW}>
          <span>คงเหลือ</span>
          <span className={`${MONO} text-small font-semibold text-ink`}>{qtyText(item.stock, item.unit)}</span>
          <span>มูลค่าคงคลัง</span>
          <span className={`${MONO} text-small font-semibold text-ink`}>
            {invalid ? '–' : money(item.stock * priceNum)}
          </span>
        </div>
        <p className="text-caption text-sub">ใช้กับใบเบิกถัดไป ใบเบิกที่ยื่นแล้วคงราคา ณ วันเบิก</p>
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
          disabled={savePrice.isPending || invalid || priceNum === item.unitPrice}
        >
          {savePrice.isPending ? 'กำลังบันทึก…' : 'บันทึกราคา'}
        </button>
      </div>
    </form>
  );
}
