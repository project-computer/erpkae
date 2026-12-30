import { useId, useState, type FormEvent } from 'react';
import { FIELD, FIELD_LABEL, FORM_GRID, INPUT, PREVIEW_WARN } from '@/shared/components/form/styles';
import { Dialog, useDialogLock } from '@/shared/components/ui/Dialog';
import {
  MODAL_ACTIONS,
  MODAL_CARD_FORM,
  MODAL_HEAD,
  MODAL_TITLE,
  btn,
} from '@/shared/components/ui/styles';
import { useNotify } from '@/shared/hooks/useToast';
import { errorMessage } from '@/shared/lib/errors';
import { useCreateProject } from '../hooks/useProjects';
import type { Project } from '../types';

type Props = {
  open: boolean;
  onClose: () => void;
  /** Receives the new project so the caller can make it the selected one. */
  onCreated: (project: Project) => void;
};

/** Keeps the native dialog mounted for focus return; the form remounts clean on every open. */
export function CreateProjectDialog({ open, onClose, onCreated }: Props) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} variant="form">
      {open && <CreateProjectForm titleId={titleId} onClose={onClose} onCreated={onCreated} />}
    </Dialog>
  );
}

function CreateProjectForm({
  titleId,
  onClose,
  onCreated,
}: {
  titleId: string;
  onClose: () => void;
  onCreated: (project: Project) => void;
}) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createProject = useCreateProject();
  useDialogLock(createProject.isPending);
  const notify = useNotify();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    try {
      const project = await createProject.mutateAsync({ name: trimmed });
      notify('สร้างโครงการแล้ว');
      onCreated(project);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'สร้างโครงการไม่สำเร็จ'));
    }
  };

  return (
    <form className={MODAL_CARD_FORM} onSubmit={(e) => void handleSubmit(e)}>
      <div className={MODAL_HEAD}>
        <h2 id={titleId} className={MODAL_TITLE}>
          สร้างโครงการ
        </h2>
      </div>
      <div className={FORM_GRID}>
        <label className={FIELD}>
          <span className={FIELD_LABEL}>ชื่อโครงการ</span>
          <input
            className={INPUT}
            name="name"
            autoComplete="off"
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        {error && (
          <p className={PREVIEW_WARN} role="alert">
            {error}
          </p>
        )}
      </div>
      <div className={MODAL_ACTIONS}>
        <button type="button" className={btn('secondary')} onClick={onClose}>
          ยกเลิก
        </button>
        <button
          type="submit"
          className={btn('primary')}
          disabled={createProject.isPending || !name.trim()}
        >
          {createProject.isPending ? 'กำลังสร้าง…' : 'สร้างโครงการ'}
        </button>
      </div>
    </form>
  );
}
