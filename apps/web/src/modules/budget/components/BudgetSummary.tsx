import { SummaryBand, type SummaryFact } from '@/shared/components/ui/SummaryBand';
import { money } from '@/shared/utils/format';

export interface BudgetTotals {
  /** All amounts are integer satang. */
  budgetSatang: number;
  actualSatang: number;
  remainingSatang: number;
  percent: number;
  progress: number;
}

type Props = {
  summary: BudgetTotals;
  canSeePrice: boolean;
};

/** Summary band on the budget page: remaining budget, usage meter and KPI cells. */
export function BudgetSummary({ summary, canSeePrice }: Props) {
  const facts: SummaryFact[] = [
    { label: 'ความคืบหน้า', value: `${summary.progress}%` },
    ...(canSeePrice
      ? [
          { label: 'งบรวม BOQ', value: money(summary.budgetSatang) },
          { label: 'ใช้จริง', value: money(summary.actualSatang) },
        ]
      : []),
  ];

  return (
    <SummaryBand
      ariaLabel="สรุปงบประมาณ"
      label="งบประมาณคงเหลือ"
      value={money(summary.remainingSatang)}
      meter={
        canSeePrice
          ? {
              percent: summary.percent,
              over: summary.remainingSatang < 0,
              caption: 'ใช้งบแล้ว',
              label: `ใช้งบ ${summary.percent}%`,
            }
          : undefined
      }
      facts={facts}
    />
  );
}
