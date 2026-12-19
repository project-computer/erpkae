import type { ReqStatus } from '../types';

export const STATUS: Record<
  ReqStatus,
  { label: string; mark: string; tone: 'warm' | 'danger' | 'success' | 'neutral' }
> = {
  pending_admin: { label: 'รออนุมัติ', mark: '!', tone: 'danger' },
  pending_warehouse: { label: 'รอจ่าย', mark: '●', tone: 'warm' },
  approved: { label: 'จ่ายแล้ว', mark: '✓', tone: 'success' },
  rejected: { label: 'ปฏิเสธ', mark: '✕', tone: 'neutral' },
};

export function StatusPill({ status }: { status: ReqStatus }) {
  const s = STATUS[status];
  return (
    <span className={`status status-${s.tone}`}>
      <span className="status-mark" aria-hidden="true">
        {s.mark}
      </span>
      {s.label}
    </span>
  );
}
