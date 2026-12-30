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
import { useAddInventory } from '../hooks/useInventory';

type Props = {
  open: boolean;
  onClose: () => void;
  /**
   * Office adds a material together with its price. Warehouse adds one without: it cannot be
   * requested until office sets a price.
   */
  priced: boolean;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean on every open. */
export function AddMaterialDialog({ open, onClose, priced }: Props) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} variant="form">
      {open && <AddMaterialForm key={String(priced)} titleId={titleId} priced={priced} onClose={onClose} />}
    </Dialog>
  );
}

function AddMaterialForm({
  titleId,
  priced,
  onClose,
}: {
  titleId: string;
  priced: boolean;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('');
  const [price, setPrice] = useState('');
  const [error, setError] = useState<string | null>(null);
  const addInventory = useAddInventory();
  useDialogLock(addInventory.isPending);
  const notify = useNotify();

  // The price is typed in baht; the API takes integer satang.
  const priceSatang = bahtToSatang(price);
  const invalid =
    !name.trim() ||
    !unit.trim() ||
    !Number.isInteger(Number(stock)) ||
    Number(stock) < 0 ||
    (priced && (priceSatang === null || priceSatang <= 0));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    setError(null);
    try {
      await addInventory.mutateAsync({
        name: name.trim(),
        unit: unit.trim(),
        stock: Number(stock),
        ...(priced && priceSatang !== null ? { unitPriceSatang: priceSatang } : {}),
      });
      notify(priced ? 'เพิ่มวัสดุแล้ว' : 'รับเข้าคลังแล้ว');
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'บันทึกไม่สำเร็จ'));
    }
  };

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleSubmit(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          {priced ? 'เพิ่มวัสดุ' : 'รับวัสดุใหม่เข้าคลัง'}
        </h2>
      </div>
      <div className={FORM_GRID}>
        <label className={FIELD}>
          <span className={FIELD_LABEL}>ชื่อวัสดุ</span>
          <input
            className={INPUT}
            name="name"
            autoComplete="off"
            maxLength={200}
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
              maxLength={50}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="เช่น ถุง, เส้น, คิว"
              required
            />
          </label>
          <label className={`${FIELD} ${FIELD_ROW_ITEM} ${FIELD_QTY}`}>
            <span className={FIELD_LABEL}>{priced ? 'จำนวนเริ่มต้น' : 'จำนวนรับเข้า'}</span>
            <input
              className={INPUT}
              type="number"
              name="stock"
              min={0}
              step={1}
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
          </label>
          {priced && (
            <label className={`${FIELD} ${FIELD_ROW_ITEM} ${FIELD_QTY}`}>
              <span className={FIELD_LABEL}>ราคา/หน่วย (บาท)</span>
              <input
                className={INPUT}
                type="number"
                name="unitPriceSatang"
                min={0.01}
                step={0.01}
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </label>
          )}
        </div>
        {!priced && <p className="text-caption text-sub">วัสดุจะยังเบิกไม่ได้จนกว่าออฟฟิศจะตั้งราคา</p>}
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
          disabled={addInventory.isPending || invalid}
        >
          {addInventory.isPending
            ? 'กำลังบันทึก…'
            : priced
              ? 'เพิ่มวัสดุ'
              : 'รับเข้าคลัง'}
        </button>
      </div>
    </form>
  );
}
