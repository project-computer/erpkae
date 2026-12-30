import { SummaryBand, type SummaryFact } from '@/shared/components/ui/SummaryBand';
import { money, percent } from '@/shared/utils/format';
import type { Project } from '../types';

export interface BudgetTotals {
  /** All amounts are integer satang. */
  budgetSatang: number;
  actualSatang: number;
  remainingSatang: number;
  percent: number;
  progress: number;
}

/** Single source of truth for project money/progress totals used by Budget and Dashboard. */
export function summarizeProject(project: Project | undefined): BudgetTotals {
  const tasks = project?.tasks ?? [];
  const budgetSatang = tasks.reduce((sum, task) => sum + (task.budgetSatang ?? 0), 0);
  const actualSatang = tasks.reduce((sum, task) => sum + (task.actualCostSatang ?? 0), 0);
  return {
    budgetSatang,
    actualSatang,
    remainingSatang: tasks.reduce((sum, task) => sum + task.remainingBudgetSatang, 0),
    percent: percent(actualSatang, budgetSatang),
    progress:
      tasks.length > 0
        ? Math.round(tasks.reduce((sum, task) => sum + task.progress, 0) / tasks.length)
        : 0,
  };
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
