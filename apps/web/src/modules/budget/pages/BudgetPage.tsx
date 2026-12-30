import { useMemo, useState } from 'react';
import { canSeePrice, useAuth } from '@/modules/auth';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ErrorState } from '@/shared/components/ui/ErrorState';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { PANEL, PANEL_BODY, btn } from '@/shared/components/ui/styles';
import { useNotify } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { AddTaskDialog } from '../components/AddTaskDialog';
import { BudgetSummary, summarizeProject } from '../components/BudgetSummary';
import { BudgetTable } from '../components/BudgetTable';
import { CreateProjectDialog } from '../components/CreateProjectDialog';
import { ProjectContext } from '../components/ProjectContext';
import { useSelectedProject, useUpdateProgress } from '../hooks/useProjects';
import { canAddTask as canAddTaskFor, canCreateProject as canCreateProjectFor } from '../permissions';

export function BudgetPage() {
  const { user } = useAuth();
  const { project, projects, select, isLoading, error, refetch } = useSelectedProject();
  const updateProgress = useUpdateProgress();
  const notify = useNotify();
  const [taskOpen, setTaskOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);

  const role = user?.role ?? 'engineer';
  const seePrice = canSeePrice(role);
  const canAdd = canAddTaskFor(role);
  const canCreate = canCreateProjectFor(role);

  const summary = useMemo(() => summarizeProject(project), [project]);

  const handleUpdateProgress = async (taskId: string, delta: number) => {
    try {
      await updateProgress.mutateAsync({ taskId, delta });
    } catch (err) {
      notify(errorMessage(err, 'อัปเดตความคืบหน้าไม่สำเร็จ'), 'danger');
    }
  };

  // A fresh installation has no project yet; nothing below makes sense until office creates one.
  const noProjects = !isLoading && !error && projects.length === 0;

  return (
    <>
      <PageHeader
        title="งบประมาณ"
        icon="budget"
        sub="เปรียบเทียบงบประมาณ การใช้จ่ายจริง และความคืบหน้าของแต่ละหมวดงาน"
        context={<ProjectContext />}
        actions={
          <>
            {canCreate && (
              <button
                type="button"
                className={noProjects ? btn('primary') : btn('secondary')}
                onClick={() => setProjectOpen(true)}
              >
                สร้างโครงการ
              </button>
            )}
            {canAdd && project && (
              <button type="button" className={btn('primary')} onClick={() => setTaskOpen(true)}>
                เพิ่มหมวดงาน
              </button>
            )}
          </>
        }
      />

      {error ? (
        <ErrorState
          className="mt-5"
          message={errorMessage(error, 'โหลดโครงการไม่สำเร็จ')}
          onRetry={() => void refetch()}
        />
      ) : noProjects ? (
        <section className={`${PANEL} mt-5`} aria-label="โครงการ">
          <div className={PANEL_BODY}>
            <EmptyState
              title="ยังไม่มีโครงการ"
              text={canCreate ? 'สร้างโครงการแรกเพื่อเริ่มวางงบประมาณ' : 'รอออฟฟิศสร้างโครงการแรก'}
            />
          </div>
        </section>
      ) : (
        <>
          <BudgetSummary summary={summary} canSeePrice={seePrice} />

          <BudgetTable
            project={project}
            role={role}
            canSeePrice={seePrice}
            loading={isLoading}
            busy={updateProgress.isPending}
            onUpdateProgress={(taskId, delta) => void handleUpdateProgress(taskId, delta)}
          />
        </>
      )}

      <AddTaskDialog open={taskOpen} projectId={project?.id} onClose={() => setTaskOpen(false)} />

      <CreateProjectDialog
        open={projectOpen}
        onClose={() => setProjectOpen(false)}
        onCreated={(created) => select(created.id)}
      />
    </>
  );
}
