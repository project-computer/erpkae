import {
  DATA_CARD,
  DATA_CARD_NAME,
  DATA_CARD_ROW,
  DATA_CARD_TOP,
  NUM,
  TABLE,
  TABLE_BODY,
  TABLE_WRAP,
  TD,
  TH,
  TH_NUM,
} from '@/shared/components/data-table/styles';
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
} from '@/shared/components/ui/styles';
import { moneyOrDash, num } from '@/shared/utils/format';
import { LOW_STOCK } from '../constants';
import type { InventoryItem } from '../types';

type Props = {
  inventory: InventoryItem[];
  canSeePrice: boolean;
  loading: boolean;
};

/** Desktop table + mobile record cards for the stock list. */
export function InventoryTable({ inventory, canSeePrice, loading }: Props) {
  return (
    <section className={`${PANEL} mt-6`} aria-label="รายการวัสดุ" data-sample="seed inventory">
      <div className={PANEL_HEAD}>
        <h2 className={PANEL_TITLE}>รายการวัสดุ</h2>
        <span className={PANEL_COUNT}>{inventory.length}</span>
      </div>

      {loading ? (
        <div className={PANEL_BODY}>
          <span className={`${SK_LINE} ${SK_WIDTH.w70}`} />
          <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
        </div>
      ) : inventory.length === 0 ? (
        <div className={PANEL_BODY}>
          <EmptyState title="ยังไม่มีวัสดุในคลัง" />
        </div>
      ) : (
        <>
          <div className={`${TABLE_WRAP} hidden md:block`}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>วัสดุ</th>
                  <th className={TH_NUM}>คงเหลือ</th>
                  {canSeePrice && <th className={TH_NUM}>ราคา/หน่วย</th>}
                  {canSeePrice && <th className={TH_NUM}>มูลค่า</th>}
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
                    {canSeePrice && (
                      <td className={`${TD} ${NUM} ${MONO}`}>{moneyOrDash(item.unitPrice)}</td>
                    )}
                    {canSeePrice && (
                      <td className={`${TD} ${NUM} ${MONO}`}>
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
                {canSeePrice && (
                  <div className={DATA_CARD_ROW}>
                    <span>ราคา/หน่วย</span>
                    <span className={`${MONO} text-ink`}>{moneyOrDash(item.unitPrice)}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
