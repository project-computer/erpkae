import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastTone = 'success' | 'danger';

export interface ToastMsg {
  id: number;
  message: string;
  tone: ToastTone;
}

const LIFETIME = 4200;

/** Transient confirmations. One queue, auto-dismissed, announced politely. */
export function useToast() {
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const nextId = useRef(1);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    []
  );

  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, message, tone }]);
    timers.current.push(
      window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), LIFETIME)
    );
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  return { toasts, notify, dismiss };
}
