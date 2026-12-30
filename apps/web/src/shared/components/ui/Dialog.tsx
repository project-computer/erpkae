import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { MODAL, MODAL_FORM } from './styles';

type Props = {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  variant?: 'default' | 'form';
  /** Blocks Esc/backdrop dismissal, e.g. while a mutation is in flight. */
  locked?: boolean;
  children: ReactNode;
};

const DialogLockContext = createContext<((locked: boolean) => void) | null>(null);

/** Lets a form inside a Dialog keep it open while its submission is pending. */
export function useDialogLock(locked: boolean) {
  const setLocked = useContext(DialogLockContext);
  useEffect(() => {
    setLocked?.(locked);
    return () => setLocked?.(false);
  }, [locked, setLocked]);
}

/**
 * Native <dialog> so focus trapping, Esc and the top layer come from the
 * platform. The interaction kit animates it in from its origin.
 */
export function Dialog({ open, onClose, labelledBy, variant = 'default', locked = false, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [childLocked, setChildLocked] = useState(false);
  const lockedRef = useRef(false);
  lockedRef.current = locked || childLocked;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    else if (!open && el.open) el.close();
  }, [open]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (lockedRef.current) {
      event.preventDefault();
      return;
    }
    onClose();
  };

  return (
    <dialog
      ref={ref}
      className={variant === 'form' ? `${MODAL} ${MODAL_FORM}` : MODAL}
      aria-labelledby={labelledBy}
      onCancel={handleCancel}
      onClose={onClose}
    >
      <DialogLockContext.Provider value={setChildLocked}>{children}</DialogLockContext.Provider>
    </dialog>
  );
}
