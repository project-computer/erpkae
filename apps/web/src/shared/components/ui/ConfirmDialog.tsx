import { useId, type ReactNode } from 'react';
import { btn, MODAL_ACTIONS, MODAL_CARD, MODAL_HEAD, MODAL_TITLE } from './styles';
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
    <Dialog open={open} onClose={onCancel} labelledBy={titleId} locked={pending}>
      <div className={MODAL_CARD}>
        <div className={MODAL_HEAD}>
          <h2 id={titleId} className={MODAL_TITLE}>
            {title}
          </h2>
        </div>
        {children}
        <div className={MODAL_ACTIONS}>
          <button type="button" className={btn('secondary')} onClick={onCancel} disabled={pending}>
            ยกเลิก
          </button>
          <button
            type="button"
            className={btn(tone)}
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
