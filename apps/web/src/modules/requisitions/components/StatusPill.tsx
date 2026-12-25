import {
  STATUS as STATUS_CLASS,
  STATUS_MARK,
  STATUS_TONE,
} from '@/shared/components/ui/styles';
import { REQUISITION_STATUS } from '../constants';
import type { ReqStatus } from '../types';

export function StatusPill({ status }: { status: ReqStatus }) {
  const s = REQUISITION_STATUS[status];
  return (
    <span className={STATUS_CLASS}>
      <span className={`${STATUS_MARK} ${STATUS_TONE[s.tone]}`} aria-hidden="true">
        {s.mark}
      </span>
      {s.label}
    </span>
  );
}
