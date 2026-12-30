import { create } from 'zustand';

export type ToastTone = 'success' | 'danger';

export interface ToastMsg {
  id: number;
  message: string;
  tone: ToastTone;
}

const LIFETIME = 4200;

interface ToastState {
  toasts: ToastMsg[];
  notify: (message: string, tone?: ToastTone) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

/** Transient confirmations. One queue, auto-dismissed, announced politely. */
export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  notify: (message, tone = 'success') => {
    const id = nextId++;
    set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
    window.setTimeout(
      () => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
      LIFETIME
    );
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

export function useToast() {
  const toasts = useToastStore((state) => state.toasts);
  const notify = useToastStore((state) => state.notify);
  const dismiss = useToastStore((state) => state.dismiss);
  return { toasts, notify, dismiss };
}

/** Notify-only hook: callers do not re-render when the toast list changes. */
export function useNotify() {
  return useToastStore((state) => state.notify);
}
