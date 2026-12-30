import type { Role } from '@/modules/auth';
import type { ReqStatus } from './types';

export type RequisitionFilter = 'all' | ReqStatus | 'closed';

export const REQUISITION_FILTERS: { id: RequisitionFilter; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'pending_admin', label: 'รออนุมัติ' },
  { id: 'pending_warehouse', label: 'รอจ่ายของ' },
  { id: 'closed', label: 'ปิดแล้ว' },
];

/** Every role opens on the full list so the detail pane is never blank; tabs narrow to the queue they act on. */
export const DEFAULT_FILTER: Record<Role, RequisitionFilter> = {
  admin: 'all',
  warehouse: 'pending_warehouse',
  engineer: 'all',
  office: 'all',
};

/** Status vocabulary from DESIGN.md: tone rides on the typographic mark, never color alone. */
export const REQUISITION_STATUS: Record<
  ReqStatus,
  { label: string; mark: string; tone: 'warm' | 'danger' | 'success' | 'neutral' }
> = {
  pending_admin: { label: 'รออนุมัติ', mark: '!', tone: 'danger' },
  pending_warehouse: { label: 'รอจ่าย', mark: '●', tone: 'warm' },
  approved: { label: 'จ่ายแล้ว', mark: '✓', tone: 'success' },
  rejected: { label: 'ปฏิเสธ', mark: '✕', tone: 'neutral' },
};
