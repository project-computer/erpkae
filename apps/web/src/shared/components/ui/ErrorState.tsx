import type { ReactNode } from 'react';
import { btn } from './styles';

type Props = {
  message: string;
  onRetry?: () => void;
  className?: string;
  children?: ReactNode;
};

/**
 * Inline error with mark, message and an optional retry action. A failed load is shown as this,
 * never as an empty list. `children` adds what the message alone cannot say (for example a
 * request id to report).
 */
export function ErrorState({ message, onRetry, className, children }: Props) {
  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 rounded-container border border-[color-mix(in_srgb,var(--destructive)_28%,transparent)] bg-danger-soft px-3.5 py-2.5 text-small text-danger ${className ?? ''}`}
      role="alert"
    >
      <span
        className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-pill border border-current font-mono text-caption font-semibold"
        aria-hidden="true"
      >
        !
      </span>
      <span className="min-w-0 flex-1">{message}</span>
      {children}
      {onRetry && (
        <button type="button" className={btn('alert', 'sm')} onClick={onRetry}>
          ลองอีกครั้ง
        </button>
      )}
    </div>
  );
}
