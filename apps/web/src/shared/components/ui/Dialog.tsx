import { useEffect, useRef, type ReactNode } from 'react';
import { MODAL, MODAL_FORM } from './styles';

type Props = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  variant?: 'default' | 'form';
  children: ReactNode;
};

/**
 * Native <dialog> so focus trapping, Esc and the top layer come from the
 * platform. The interaction kit animates it in from its origin.
 */
export function Dialog({ open, onClose, labelledBy, variant = 'default', children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={variant === 'form' ? `${MODAL} ${MODAL_FORM}` : MODAL}
      aria-labelledby={labelledBy}
      onCancel={onClose}
      onClose={onClose}
    >
      {children}
    </dialog>
  );
}
