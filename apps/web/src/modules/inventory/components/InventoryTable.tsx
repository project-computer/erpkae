import {
  ACTIONS_COL,
  DATA_CARD,
  DATA_CARD_NAME,
  DATA_CARD_ROW,
  DATA_CARD_TOP,
  MINI,
  NUM,
  ROW_ACTIONS,
  TABLE,
  TABLE_BODY,
  TABLE_WRAP,
  TD,
  TH,
  TH_ACTIONS,
  TH_NUM,
} from '@/shared/components/data-table/styles';
import { SearchInput } from '@/shared/components/form/SearchInput';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import {
  MONO,
  PANEL,
  PANEL_BODY,
  PANEL_COUNT,
  PANEL_HEAD,
  PANEL_TITLE,
  SK_LINE,
  SK_WIDTH,
  STATUS,
  STATUS_MARK,
  STATUS_TONE,
  btn,
} from '@/shared/components/ui/styles';
import { moneyOrDash, num } from '@/shared/utils/format';
import { LOW_STOCK } from '../constants';
import type { InventoryItem } from '../types';

type Props = {
  /** Rows to draw: the ones matching the search, up to the amount shown so far. */
  inventory: InventoryItem[];
  /** Rows that match the search, before the cap. */
  total: number;
  search: string;
  onSearchChange: (value: string) => void;
  /** Present while more matching rows are waiting to be shown. */
  onShowMore?: () => void;
  canSeePrice: boolean;
  canPrice: boolean;
  canReceive: boolean;
  loading: boolean;
  /** Marks the list as sample content while the API reports demo data. */
  sample?: string;
  onReceive: (item: InventoryItem) => void;
  onSetPrice: (item: InventoryItem) => void;
};

/** Price for roles that see it; for the others whether the material may be requested yet. */
function PriceCell({ item, canSeePrice }: { item: InventoryItem; canSeePrice: boolean }) {
  if (!item.priced) {
    return (
      <span className={STATUS}>
        <span className={`${STATUS_MARK} ${STATUS_TONE.warm}`} aria-hidden="true">
          !
        </span>
        รอตั้งราคา
      </span>
    );
  }
  return <>{canSeePrice ? moneyOrDash(item.unitPriceSatang) : 'ตั้งราคาแล้ว'}</>;
}

type ActionsProps = {
  item: InventoryItem;
  canPrice: boolean;
  canReceive: boolean;
  onReceive: (item: InventoryItem) => void;
  onSetPrice: (item: InventoryItem) => void;
};

function RowActions({ item, canPrice, canReceive, onReceive, onSetPrice }: ActionsProps) {
  if (!canPrice && !canReceive) return null;
  return (
    <div className={ROW_ACTIONS}>
      {canReceive && (
        <button
          type="button"
          className={MINI}
          aria-label={`รับเข้าคลัง ${item.name}`}
          onClick={() => onReceive(item)}
        >
          รับเข้า
        </button>
      )}
      {canPrice && (
        <button
          type="button"
          className={MINI}
          aria-label={`${item.priced ? 'แก้ราคา' : 'ตั้งราคา'} ${item.name}`}
          onClick={() => onSetPrice(item)}
        >
          ตั้งราคา
        </button>
      )}
    </div>
  );
}

/** Desktop table + mobile record cards for the stock list. */
export function InventoryTable({
  inventory,
  total,
  search,
  onSearchChange,
  onShowMore,
  canSeePrice,
  canPrice,
  canReceive,
  loading,
  sample,
  onReceive,
  onSetPrice,
}: Props) {
  const hasActions = canPrice || canReceive;
  const emptyText = search.trim() ? 'ไม่พบวัสดุที่ค้นหา' : 'ยังไม่มีวัสดุในคลัง';
  const actions = (item: InventoryItem) => (
    <RowActions
      item={item}
      canPrice={canPrice}
      canReceive={canReceive}
      onReceive={onReceive}
      onSetPrice={onSetPrice}
    />
  );

  return (
    <section className={`${PANEL} mt-6`} aria-label="รายการวัสดุ" data-sample={sample}>
      <div className={PANEL_HEAD}>
        <div className="flex items-baseline gap-2">
          <h2 className={PANEL_TITLE}>รายการวัสดุ</h2>
          <span className={PANEL_COUNT}>{num(total)}</span>
        </div>
        <SearchInput value={search} onChange={onSearchChange} label="ค้นหาวัสดุ" />
      </div>

      {loading ? (
        <div className={PANEL_BODY}>
          <span className={`${SK_LINE} ${SK_WIDTH.w70}`} />
          <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
        </div>
      ) : inventory.length === 0 ? (
        <div className={PANEL_BODY}>
          <EmptyState title={emptyText} />
        </div>
      ) : (
        <>
          <div className={`${TABLE_WRAP} hidden md:block`}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>วัสดุ</th>
                  <th className={TH_NUM}>คงเหลือ</th>
                  <th className={TH_NUM}>ราคา/หน่วย</th>
                  {canSeePrice && <th className={TH_NUM}>มูลค่า</th>}
                  {hasActions && <th className={TH_ACTIONS}>จัดการ</th>}
                </tr>
              </thead>
              <tbody className={TABLE_BODY}>
                {inventory.map((item) => (
                  <tr key={item.id}>
                    <td className={TD}>{item.name}</td>
                    <td className={`${TD} ${NUM} ${MONO}`}>
                      {num(item.stock)} {item.unit}
                      {item.stock <= LOW_STOCK && (
                        <span className={`${STATUS} ml-2`}>
                          <span
                            className={`${STATUS_MARK} ${STATUS_TONE.danger}`}
                            aria-hidden="true"
                          >
                            !
                          </span>
                          ต่ำ
                        </span>
                      )}
                    </td>
                    <td className={`${TD} ${NUM} ${MONO}`}>
                      <PriceCell item={item} canSeePrice={canSeePrice} />
                    </td>
                    {canSeePrice && (
                      <td className={`${TD} ${NUM} ${MONO}`}>
                        {moneyOrDash(item.unitPriceSatang === null ? null : item.stock * item.unitPriceSatang)}
                      </td>
                    )}
                    {hasActions && (
                      <td className={`${TD} ${ACTIONS_COL}`}>{actions(item)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="md:hidden">
            {inventory.map((item) => (
              <div key={item.id} className={DATA_CARD}>
                <div className={DATA_CARD_TOP}>
                  <span className={DATA_CARD_NAME}>{item.name}</span>
                  {item.stock <= LOW_STOCK ? (
                    <span className={STATUS}>
                      <span
                        className={`${STATUS_MARK} ${STATUS_TONE.danger}`}
                        aria-hidden="true"
                      >
                        !
                      </span>
                      ต่ำ
                    </span>
                  ) : (
                    <span className={STATUS}>
                      <span
                        className={`${STATUS_MARK} ${STATUS_TONE.success}`}
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                      พร้อม
                    </span>
                  )}
                </div>
                <div className={DATA_CARD_ROW}>
                  <span>คงเหลือ</span>
                  <span className={`${MONO} text-ink`}>
                    {num(item.stock)} {item.unit}
                  </span>
                </div>
                <div className={DATA_CARD_ROW}>
                  <span>ราคา/หน่วย</span>
                  <span className={`${MONO} ${item.priced ? 'text-ink' : 'text-sub'}`}>
                    <PriceCell item={item} canSeePrice={canSeePrice} />
                  </span>
                </div>
                {canSeePrice && (
                  <div className={DATA_CARD_ROW}>
                    <span>มูลค่า</span>
                    <span className={`${MONO} text-ink`}>
                      {moneyOrDash(item.unitPriceSatang === null ? null : item.stock * item.unitPriceSatang)}
                    </span>
                  </div>
                )}
                {hasActions && <div className={`${ROW_ACTIONS} mt-2 justify-start`}>{actions(item)}</div>}
              </div>
            ))}
          </div>
          {onShowMore && (
            <div className="flex min-h-11 items-center justify-between gap-3 border-t border-line px-5 py-1.5">
              <span className={PANEL_COUNT}>
                {num(inventory.length)} / {num(total)}
              </span>
              <button type="button" className={btn('ghost', 'sm')} onClick={onShowMore}>
                แสดงเพิ่ม
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
