import { useId, type ReactNode } from 'react';
import { Dialog } from './Dialog';

type Tone = 'primary' | 'danger' | 'positive';

type Props = {
  open: boolean;
  title: string;
  confirmLabel: string;
  tone?: Tone;
  pending?: boolean;
  confirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
};

export function ConfirmDialog({
  open,
  title,
  confirmLabel,
  tone = 'primary',
  pending = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
  children,
}: Props) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onCancel} labelledBy={titleId}>
      <div className="modal-card">
        <div className="modal-head">
          <h2 id={titleId} className="modal-title">
            {title}
          </h2>
        </div>
        {children}
        <div className="modal-actions">
          <button
            type="button"
            className="ui-press ui-focus btn btn-secondary"
            onClick={onCancel}
            disabled={pending}
          >
            ยกเลิก
          </button>
          <button
            type="button"
            className={`ui-press ui-focus btn btn-${tone}`}
            onClick={onConfirm}
            disabled={pending || confirmDisabled}
          >
            {pending ? 'กำลังดำเนินการ…' : confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
