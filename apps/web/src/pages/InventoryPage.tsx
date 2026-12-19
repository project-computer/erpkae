import { useId, useMemo, useState, type FormEvent } from 'react';
import { api } from '../api';
import { Dialog } from '../components/Dialog';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { LOW_STOCK, money, moneyOrDash, num } from '../lib/format';
import type { InventoryItem, Role } from '../types';

type Props = {
  inventory: InventoryItem[];
  role: Role;
  canSeePrice: boolean;
  loading: boolean;
  busy: boolean;
  run: <T>(task: () => Promise<T>) => Promise<T | null>;
  notify: (message: string, tone?: 'success' | 'danger') => void;
  error: string | null;
  clearError: () => void;
};

export function InventoryPage({
  inventory,
  role,
  canSeePrice,
  loading,
  busy,
  run,
  notify,
  error,
  clearError,
}: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('');
  const [price, setPrice] = useState('');
  const titleId = useId();

  const canManage = role === 'office';

  const lowCount = useMemo(
    () => inventory.filter((i) => i.stock <= LOW_STOCK).length,
    [inventory]
  );
  const stockValue = useMemo(
    () => inventory.reduce((sum, i) => sum + i.stock * (i.unitPrice ?? 0), 0),
    [inventory]
  );

  const openForm = () => {
    clearError();
    setName('');
    setUnit('');
    setStock('');
    setPrice('');
    setOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !unit.trim() || Number(price) <= 0) return;
    const created = await run(() =>
      api.addInventory({
        name: name.trim(),
        unit: unit.trim(),
        stock: Number(stock) || 0,
        unitPrice: Number(price),
      })
    );
    if (created) {
      notify('รับวัสดุเข้าคลังแล้ว');
      setOpen(false);
    }
  };

  return (
    <>
      <PageHeader
        title="คลังวัสดุ"
        context={
          <>
            <span>วัสดุคงคลัง</span>
            <span className="context-sep">·</span>
            <span>{num(inventory.length)} รายการ</span>
          </>
        }
        actions={
          canManage ? (
            <button type="button" className="ui-press ui-focus btn btn-primary" onClick={openForm}>
              รับวัสดุเข้าคลัง
            </button>
          ) : undefined
        }
      />

      <section className="hero" aria-label="สรุปคลัง">
        <div className="hero-figure">
          <p className="hero-label">{canSeePrice ? 'มูลค่าคงคลัง' : 'รายการวัสดุ'}</p>
          <p className="hero-big">
            {canSeePrice ? money(stockValue) : num(inventory.length)}
          </p>
          <span className={`meta-chip ${lowCount > 0 ? 'is-low' : ''}`}>
            {lowCount > 0 ? `สต็อกต่ำ ${lowCount} รายการ` : 'สต็อกปกติ'}
          </span>
        </div>
        <div className="hero-grid">
          <div className="kpi">
            <span className="kpi-label">รายการวัสดุ</span>
            <span className="kpi-value">{num(inventory.length)}</span>
          </div>
          <div className="kpi">
            <span className="kpi-label">สต็อกต่ำ</span>
            <span className="kpi-value">{num(lowCount)}</span>
          </div>
        </div>
      </section>

      <section className="panel mt-4" aria-label="รายการวัสดุ" data-sample="seed inventory">
        <div className="panel-head">
          <h2 className="panel-title">รายการวัสดุ</h2>
          <span className="panel-count">{inventory.length}</span>
        </div>

        {loading ? (
          <div className="panel-body">
            <span className="skeleton sk-line sk-w70" />
            <span className="skeleton sk-line sk-w40" />
          </div>
        ) : inventory.length === 0 ? (
          <EmptyState title="ยังไม่มีวัสดุในคลัง" />
        ) : (
          <>
            <div className="table-wrap hidden md:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>วัสดุ</th>
                    <th className="num">คงเหลือ</th>
                    {canSeePrice && <th className="num">ราคา/หน่วย</th>}
                    {canSeePrice && <th className="num">มูลค่า</th>}
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td className="num mono">
                        {num(item.stock)} {item.unit}
                        {item.stock <= LOW_STOCK && (
                          <span className="status status-danger ml-2">
                            <span className="status-mark" aria-hidden="true">
                              !
                            </span>
                            ต่ำ
                          </span>
                        )}
                      </td>
                      {canSeePrice && <td className="num mono">{moneyOrDash(item.unitPrice)}</td>}
                      {canSeePrice && (
                        <td className="num mono">
                          {moneyOrDash(item.unitPrice === null ? null : item.stock * item.unitPrice)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden">
              {inventory.map((item) => (
                <div key={item.id} className="data-card">
                  <div className="data-card-top">
                    <span className="data-card-name">{item.name}</span>
                    {item.stock <= LOW_STOCK ? (
                      <span className="status status-danger">
                        <span className="status-mark" aria-hidden="true">
                          !
                        </span>
                        ต่ำ
                      </span>
                    ) : (
                      <span className="status status-success">
                        <span className="status-mark" aria-hidden="true">
                          ✓
                        </span>
                        พร้อม
                      </span>
                    )}
                  </div>
                  <div className="data-card-row">
                    <span>คงเหลือ</span>
                    <span className="mono">
                      {num(item.stock)} {item.unit}
                    </span>
                  </div>
                  {canSeePrice && (
                    <div className="data-card-row">
                      <span>ราคา/หน่วย</span>
                      <span className="mono">{moneyOrDash(item.unitPrice)}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <Dialog open={open} onClose={() => setOpen(false)} labelledBy={titleId} variant="form">
        <form className="modal-card" onSubmit={(e) => void handleSubmit(e)}>
          <div className="modal-head">
            <h2 id={titleId} className="modal-title">
              รับวัสดุเข้าคลัง
            </h2>
          </div>
          <div className="form-grid">
            <label className="field">
              <span className="field-label">ชื่อวัสดุ</span>
              <input
                className="input ui-field"
                name="name"
                autoComplete="off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span className="field-label">หน่วย</span>
                <input
                  className="input ui-field"
                  name="unit"
                  autoComplete="off"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="เช่น ถุง, เส้น, คิว"
                  required
                />
              </label>
              <label className="field field-qty">
                <span className="field-label">จำนวนรับเข้า</span>
                <input
                  className="input ui-field"
                  type="number"
                  name="stock"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                />
              </label>
              <label className="field field-qty">
                <span className="field-label">ราคา/หน่วย</span>
                <input
                  className="input ui-field"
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
          {error && <p className="preview-warn">{error}</p>}
          <div className="modal-actions">
            <button
              type="button"
              className="ui-press ui-focus btn btn-secondary"
              onClick={() => setOpen(false)}
            >
              ยกเลิก
            </button>
            <button type="submit" className="ui-press ui-focus btn btn-primary" disabled={busy}>
              {busy ? 'กำลังบันทึก…' : 'รับเข้าคลัง'}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
