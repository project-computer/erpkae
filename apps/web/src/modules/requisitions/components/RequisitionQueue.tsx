import { SEARCH_INPUT } from '@/shared/components/form/styles';
import { Icon } from '@/shared/components/ui/Icon';
import {
  PANEL,
  PANEL_HEAD,
  PANEL_TITLE,
  SK_LINE,
  SK_WIDTH,
} from '@/shared/components/ui/styles';
import { moneyOrDash, qtyText } from '@/shared/utils/format';
import { REQUISITION_FILTERS, type RequisitionFilter } from '../constants';
import type { Requisition } from '../types';
import { StatusPill } from './StatusPill';

type Props = {
  filtered: Requisition[];
  counts: Record<RequisitionFilter, number>;
  filter: RequisitionFilter;
  search: string;
  activeId: string | null;
  loading: boolean;
  hiddenOnMobile: boolean;
  canSeePrice: boolean;
  onFilterChange: (filter: RequisitionFilter) => void;
  onSearchChange: (search: string) => void;
  onSelect: (id: string) => void;
};

/** Searchable, status-filtered requisition queue (left pane on desktop). */
export function RequisitionQueue({
  filtered,
  counts,
  filter,
  search,
  activeId,
  loading,
  hiddenOnMobile,
  canSeePrice,
  onFilterChange,
  onSearchChange,
  onSelect,
}: Props) {
  return (
    <section
      className={`${PANEL} ${hiddenOnMobile ? 'max-lg:hidden' : ''}`}
      aria-label="คิวใบเบิก"
    >
      <div className={PANEL_HEAD}>
        <h2 className={PANEL_TITLE}>คิวใบเบิก</h2>
        <div className="relative flex min-w-[110px] flex-[0_1_160px] items-center">
          <Icon name="search" size={14} className="pointer-events-none absolute left-2 text-sub" />
          <input
            className={SEARCH_INPUT}
            type="search"
            name="q"
            autoComplete="off"
            placeholder="ค้นหา…"
            aria-label="ค้นหาใบเบิก"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>
      <div
        className="flex overflow-x-auto border-b border-line px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="กรองสถานะ"
      >
        {REQUISITION_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className="ui-press ui-focus mb-[-1px] h-9 cursor-pointer whitespace-nowrap border-0 border-b-2 border-transparent bg-transparent px-2 font-sans text-label font-semibold text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:text-ink aria-pressed:border-ink aria-pressed:text-ink max-mobile:h-10"
            aria-pressed={filter === f.id}
            onClick={() => onFilterChange(f.id)}
          >
            {f.label}
            <span className="ml-[5px] font-mono text-caption font-medium text-sub tabular-nums">
              {counts[f.id]}
            </span>
          </button>
        ))}
      </div>
      <ul className="m-0 max-h-[620px] list-none overflow-y-auto overscroll-contain p-0 [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent] max-split:max-h-[420px] max-mobile:max-h-none">
        {loading && (
          <>
            {[0, 1, 2].map((i) => (
              <li key={i} className="border-b border-line px-6 py-4" aria-hidden="true">
                <span className={`${SK_LINE} ${SK_WIDTH.w60}`} />
                <span className={`${SK_LINE} ${SK_WIDTH.w90}`} />
                <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
              </li>
            ))}
          </>
        )}
        {!loading && filtered.length === 0 && (
          <li className="px-6 py-8 text-center text-small text-sub">ไม่มีใบเบิกในสถานะนี้</li>
        )}
        {filtered.map((req) => (
          <li key={req.id} className="last:[&>button]:border-b-0">
            <button
              type="button"
              className={`ui-press ui-focus block w-full cursor-pointer border-b border-line px-6 py-3.5 text-left font-sans text-ink transition-colors duration-[var(--motion-hover)] ease-color ${
                activeId === req.id
                  ? 'bg-raised shadow-[inset_2px_0_0_var(--accent)]'
                  : 'bg-transparent hover:bg-raised'
              }`}
              aria-current={activeId === req.id ? 'true' : undefined}
              onClick={() => onSelect(req.id)}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-small font-semibold">
                  {req.itemName}
                </span>
                {canSeePrice && (
                  <span className="shrink-0 whitespace-nowrap font-mono text-small font-medium tabular-nums">
                    {moneyOrDash(req.totalCost)}
                  </span>
                )}
              </span>
              <span className="mt-1 flex items-center justify-between gap-3">
                <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-caption text-sub">
                  {req.taskName} · {qtyText(req.qty, req.unit)}
                </span>
                <StatusPill status={req.status} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
