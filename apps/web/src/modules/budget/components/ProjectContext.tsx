import { Select } from '@/shared/components/ui/Select';
import { daysText } from '@/shared/utils/format';
import { useSelectedProject } from '../hooks/useProjects';

/**
 * Page-header context: which project is being worked in. With one project it is plain text; with
 * several it becomes a quiet picker so the user can switch without leaving the page.
 */
export function ProjectContext() {
  const { project, projects, select } = useSelectedProject();

  return (
    <>
      {projects.length > 1 ? (
        <Select
          variant="quiet"
          ariaLabel="เลือกโครงการ"
          panelMinWidth={260}
          value={project?.id ?? ''}
          options={projects.map((option) => ({ value: option.id, label: option.name }))}
          onChange={select}
        />
      ) : (
        <span>{project?.name ?? 'โครงการ'}</span>
      )}
      <span className="opacity-50">·</span>
      <span>{daysText(project?.remainingDays)}</span>
    </>
  );
}
