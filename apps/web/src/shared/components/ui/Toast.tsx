import { useToast } from '@/shared/hooks/useToast';
import { TOAST, TOAST_MARK, TOAST_STACK, TOAST_TONE } from './styles';

export function ToastStack() {
  const { toasts } = useToast();

  return (
    <div className={TOAST_STACK} aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={TOAST}
          role={t.tone === 'danger' ? 'alert' : 'status'}
        >
          <span className={`${TOAST_MARK} ${TOAST_TONE[t.tone]}`} aria-hidden="true">
            {t.tone === 'success' ? '✓' : '!'}
          </span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
