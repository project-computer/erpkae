import { SummaryBand, type SummaryFact } from '@/shared/components/ui/SummaryBand';
import { money } from '@/shared/utils/format';

export interface BudgetTotals {
  budget: number;
  actual: number;
  remaining: number;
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
          { label: 'งบรวม BOQ', value: money(summary.budget) },
          { label: 'ใช้จริง', value: money(summary.actual) },
        ]
      : []),
  ];

  return (
    <SummaryBand
      ariaLabel="สรุปงบประมาณ"
      label="งบประมาณคงเหลือ"
      value={money(summary.remaining)}
      meter={
        canSeePrice
          ? {
              percent: summary.percent,
              over: summary.remaining < 0,
              caption: 'ใช้งบแล้ว',
              label: `ใช้งบ ${summary.percent}%`,
            }
          : undefined
      }
      facts={facts}
    />
  );
}
