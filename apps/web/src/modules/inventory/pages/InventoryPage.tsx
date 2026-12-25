import { useMemo, useState } from 'react';
import { canSeePrice, useAuth } from '@/modules/auth';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { SummaryBand } from '@/shared/components/ui/SummaryBand';
import { btn } from '@/shared/components/ui/styles';
import { money, num } from '@/shared/utils/format';
import { InventoryTable } from '../components/InventoryTable';
import { ReceiveInventoryDialog } from '../components/ReceiveInventoryDialog';
import { LOW_STOCK } from '../constants';
import { useInventory } from '../hooks/useInventory';
import { canManageInventory } from '../permissions';
import type { InventoryItem } from '../types';

const EMPTY_INVENTORY: InventoryItem[] = [];

export function InventoryPage() {
  const { user } = useAuth();
  const inventoryQuery = useInventory();
  const [open, setOpen] = useState(false);

  const inventory = inventoryQuery.data ?? EMPTY_INVENTORY;
  const role = user?.role ?? 'engineer';
  const seePrice = canSeePrice(role);
  const canManage = canManageInventory(role);

  const lowCount = useMemo(
    () => inventory.filter((i) => i.stock <= LOW_STOCK).length,
    [inventory]
  );
  const stockValue = useMemo(
    () => inventory.reduce((sum, i) => sum + i.stock * (i.unitPrice ?? 0), 0),
    [inventory]
  );

  return (
    <>
      <PageHeader
        title="คลังวัสดุ"
        actions={
          canManage ? (
            <button type="button" className={btn('primary')} onClick={() => setOpen(true)}>
              รับวัสดุเข้าคลัง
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

      <InventoryTable inventory={inventory} canSeePrice={seePrice} loading={inventoryQuery.isLoading} />

      <ReceiveInventoryDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
