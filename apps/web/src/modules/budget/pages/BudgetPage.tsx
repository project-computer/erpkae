import { useMemo, useState } from 'react';
import { canSeePrice, useAuth } from '@/modules/auth';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { btn } from '@/shared/components/ui/styles';
import { useToast } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { daysText, percent } from '@/shared/utils/format';
import { AddTaskDialog } from '../components/AddTaskDialog';
import { BudgetSummary, type BudgetTotals } from '../components/BudgetSummary';
import { BudgetTable } from '../components/BudgetTable';
import { useProjects, useUpdateProgress } from '../hooks/useProjects';
import { canAddTask as canAddTaskFor } from '../permissions';

export function BudgetPage() {
  const { user } = useAuth();
  const projectsQuery = useProjects();
  const updateProgress = useUpdateProgress();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);

  const role = user?.role ?? 'engineer';
  const seePrice = canSeePrice(role);
  const project = projectsQuery.data?.[0];
  const canAdd = canAddTaskFor(role);

  const summary = useMemo<BudgetTotals>(() => {
    const tasks = project?.tasks ?? [];
    const total = tasks.reduce((s, t) => s + (t.budget ?? 0), 0);
    const actual = tasks.reduce((s, t) => s + (t.actualCost ?? 0), 0);
    return {
      budget: total,
      actual,
      remaining: tasks.reduce((s, t) => s + t.remainingBudget, 0),
      percent: percent(actual, total),
      progress:
        tasks.length > 0
          ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
          : 0,
    };
  }, [project]);

  const handleUpdateProgress = async (taskId: string, delta: number) => {
    try {
      await updateProgress.mutateAsync({ taskId, delta });
    } catch (err) {
      notify(errorMessage(err, 'อัปเดตความคืบหน้าไม่สำเร็จ'), 'danger');
    }
  };

  return (
    <>
      <PageHeader
        title="งบประมาณ"
        context={
          <>
            <span>{project?.name ?? 'โครงการ'}</span>
            <span className="opacity-50">·</span>
            <span>{daysText(project?.remainingDays)}</span>
          </>
        }
        actions={
          canAdd && project ? (
            <button type="button" className={btn('primary')} onClick={() => setOpen(true)}>
              เพิ่มหมวดงาน
            </button>
          ) : undefined
        }
      />

      <BudgetSummary summary={summary} canSeePrice={seePrice} />

      <BudgetTable
        project={project}
        role={role}
        canSeePrice={seePrice}
        loading={projectsQuery.isLoading}
        busy={updateProgress.isPending}
        onUpdateProgress={(taskId, delta) => void handleUpdateProgress(taskId, delta)}
      />

      <AddTaskDialog open={open} projectId={project?.id} onClose={() => setOpen(false)} />
    </>
  );
}
