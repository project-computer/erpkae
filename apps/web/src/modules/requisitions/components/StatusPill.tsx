import { REQUISITION_STATUS } from '../constants';
import type { ReqStatus } from '../types';

const TONE = {
  danger: 'bg-danger-soft text-danger',
  warm: 'bg-warm-soft text-warm',
  success: 'bg-success-soft text-success',
  neutral: 'bg-muted text-sub',
} as const;

export function StatusPill({ status }: { status: ReqStatus }) {
  const s = REQUISITION_STATUS[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-caption leading-none font-semibold whitespace-nowrap ${TONE[s.tone]}`}
    >
      <span className="font-mono text-[10px] leading-none" aria-hidden="true">
        {s.mark}
      </span>
      {s.label}
    </span>
  );
}
