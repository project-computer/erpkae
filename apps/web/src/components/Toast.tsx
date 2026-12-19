import type { ToastMsg } from '../hooks/useToast';

export function ToastStack({ toasts }: { toasts: ToastMsg[] }) {
  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast toast-${t.tone}`}
          role={t.tone === 'danger' ? 'alert' : 'status'}
        >
          <span className="toast-mark" aria-hidden="true">
            {t.tone === 'success' ? '✓' : '!'}
          </span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
