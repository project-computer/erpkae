import { useMemo, useState } from 'react';
import { canSeePrice, useAuth } from '@/modules/auth';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { SummaryBand } from '@/shared/components/ui/SummaryBand';
import { btn } from '@/shared/components/ui/styles';
import { useHealth } from '@/shared/hooks/useHealth';
import { errorMessage } from '@/shared/lib/errors';
import { money, num } from '@/shared/utils/format';
import { AddMaterialDialog } from '../components/AddMaterialDialog';
import { InventoryTable } from '../components/InventoryTable';
import { ReceiveStockDialog } from '../components/ReceiveStockDialog';
import { SetPriceDialog } from '../components/SetPriceDialog';
import { LOW_STOCK } from '../constants';
import { useInventory } from '../hooks/useInventory';
import { canManagePrices, canReceiveStock } from '../permissions';
import type { InventoryItem } from '../types';

const EMPTY_INVENTORY: InventoryItem[] = [];
/** Rows drawn at once. The catalogue is small, but a long list should not all hit the DOM on load. */
const ROWS_SHOWN = 50;

export function InventoryPage() {
  const { user } = useAuth();
  const inventoryQuery = useInventory();
  const { health } = useHealth();
  const [search, setSearch] = useState('');
  const [rowsShown, setRowsShown] = useState(ROWS_SHOWN);
  const [addOpen, setAddOpen] = useState(false);
  const [receiving, setReceiving] = useState<InventoryItem | null>(null);
  const [pricing, setPricing] = useState<InventoryItem | null>(null);

  const role = user?.role ?? 'engineer';
  const seePrice = canSeePrice(role);
  const canPrice = canManagePrices(role);
  const canReceive = canReceiveStock(role);

  // The catalogue arrives whole in one request (it is small and every picker needs it), so
  // searching and the row cap happen here. The summary below always covers the whole catalogue.
  const inventory = inventoryQuery.data ?? EMPTY_INVENTORY;
  const term = search.trim().toLowerCase();
  const matches = useMemo(
    () =>
      term
        ? inventory.filter(
            (item) => item.name.toLowerCase().includes(term) || item.unit.toLowerCase().includes(term)
          )
        : inventory,
    [inventory, term]
  );

  const lowCount = useMemo(
    () => inventory.filter((i) => i.stock <= LOW_STOCK).length,
    [inventory]
  );
  const stockValue = useMemo(
    () => inventory.reduce((sum, i) => sum + i.stock * (i.unitPriceSatang ?? 0), 0),
    [inventory]
  );

  const changeSearch = (value: string) => {
    setSearch(value);
    setRowsShown(ROWS_SHOWN);
  };

  return (
    <>
      <PageHeader
        title="คลังวัสดุ"
        icon="inventory"
        sub="ติดตามจำนวนคงเหลือ ราคาต่อหน่วย และมูลค่าสต็อกทั้งหมด"
        actions={
          canPrice || canReceive ? (
            <button type="button" className={btn('primary')} onClick={() => setAddOpen(true)}>
              {canPrice ? 'เพิ่มวัสดุ' : 'เพิ่มวัสดุใหม่'}
            </button>
          ) : undefined
        }
      />

      <SummaryBand
        ariaLabel="สรุปคลัง"
        label={seePrice ? 'มูลค่าคงคลัง' : 'รายการวัสดุ'}
        value={seePrice ? money(stockValue) : num(inventory.length)}
        facts={[
          {
            label: 'สต็อกต่ำ',
            value: `${num(lowCount)} รายการ`,
            tone: lowCount > 0 ? 'danger' : undefined,
          },
        ]}
      />

      {inventoryQuery.error ? (
        <ErrorState
          className="mt-5"
          message={errorMessage(inventoryQuery.error, 'โหลดคลังวัสดุไม่สำเร็จ')}
          onRetry={() => void inventoryQuery.refetch()}
        />
      ) : (
        <InventoryTable
          inventory={matches.slice(0, rowsShown)}
          total={matches.length}
          search={search}
          onSearchChange={changeSearch}
          onShowMore={rowsShown < matches.length ? () => setRowsShown((n) => n + ROWS_SHOWN) : undefined}
          canSeePrice={seePrice}
          canPrice={canPrice}
          canReceive={canReceive}
          loading={inventoryQuery.isLoading}
          sample={health?.demo ? 'seed inventory' : undefined}
          onReceive={setReceiving}
          onSetPrice={setPricing}
        />
      )}

      <AddMaterialDialog open={addOpen} priced={canPrice} onClose={() => setAddOpen(false)} />
      <ReceiveStockDialog item={receiving} onClose={() => setReceiving(null)} />
      <SetPriceDialog item={pricing} onClose={() => setPricing(null)} />
    </>
  );
}
