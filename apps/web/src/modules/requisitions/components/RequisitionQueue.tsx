import { SearchInput } from '@/shared/components/form/SearchInput';
import {
  PANEL,
  PANEL_COUNT,
  PANEL_HEAD,
  PANEL_TITLE,
  SK_LINE,
  SK_WIDTH,
  btn,
} from '@/shared/components/ui/styles';
import { moneyOrDash, num, qtyText } from '@/shared/utils/format';
import { REQUISITION_FILTERS, type RequisitionFilter } from '../constants';
import type { Requisition, RequisitionCounts } from '../types';
import { StatusPill } from './StatusPill';

type Props = {
  items: Requisition[];
  /** Rows that match the current tab and search, across every page. */
  total: number;
  /** Tab counts; undefined until the first page has loaded. */
  counts: RequisitionCounts | undefined;
  filter: RequisitionFilter;
  search: string;
  activeId: string | null;
  loading: boolean;
  /** Another tab or search is loading under the rows that are already shown. */
  refreshing: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  /** The largest page the server returns is on screen; the rest needs a narrower tab or search. */
  capped: boolean;
  hiddenOnMobile: boolean;
  canSeePrice: boolean;
  onFilterChange: (filter: RequisitionFilter) => void;
  onSearchChange: (search: string) => void;
  onSelect: (id: string) => void;
  onLoadMore: () => void;
};

/** Searchable, status-filtered requisition queue (left pane on desktop). Rows come from the server. */
export function RequisitionQueue({
  items,
  total,
  counts,
  filter,
  search,
  activeId,
  loading,
  refreshing,
  loadingMore,
  hasMore,
  capped,
  hiddenOnMobile,
  canSeePrice,
  onFilterChange,
  onSearchChange,
  onSelect,
  onLoadMore,
}: Props) {
  const emptyText = search.trim() ? 'ไม่พบใบเบิกที่ค้นหา' : 'ไม่มีใบเบิกในสถานะนี้';

  return (
    <section
      className={`${PANEL} ${hiddenOnMobile ? 'max-lg:hidden' : ''}`}
      aria-label="คิวใบเบิก"
    >
      <div className={PANEL_HEAD}>
        <h2 className={PANEL_TITLE}>คิวใบเบิก</h2>
        <SearchInput value={search} onChange={onSearchChange} label="ค้นหาใบเบิก" />
      </div>
      <div
        className="flex overflow-x-auto border-b border-line px-5 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-label="กรองสถานะ"
      >
        <div className="inline-flex gap-0.5 rounded-container bg-muted p-[3px]">
          {REQUISITION_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className="ui-press ui-focus inline-flex h-7 cursor-pointer items-center gap-1 rounded-nav border-0 bg-transparent px-2.5 font-sans text-label font-medium whitespace-nowrap text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:text-ink aria-pressed:bg-surface aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-[0_1px_2px_rgb(0_0_0/0.06)] max-mobile:h-9"
              aria-pressed={filter === f.id}
              onClick={() => onFilterChange(f.id)}
            >
              {f.label}
              <span className="font-mono text-caption font-medium text-sub tabular-nums">
                {counts ? num(counts[f.id]) : '–'}
              </span>
            </button>
          ))}
        </div>
      </div>
      <ul
        className="m-0 max-h-[620px] list-none overflow-y-auto overscroll-contain p-0 [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent] max-split:max-h-[420px] max-mobile:max-h-none"
        aria-busy={refreshing || undefined}
      >
        {refreshing && (
          <li
            className="border-b border-row-line px-5 py-1.5 text-caption text-sub"
            aria-live="polite"
          >
            กำลังอัปเดต…
          </li>
        )}
        {loading && (
          <>
            {[0, 1, 2].map((i) => (
              <li key={i} className="border-b border-row-line px-5 py-3.5" aria-hidden="true">
                <span className={`${SK_LINE} ${SK_WIDTH.w60}`} />
                <span className={`${SK_LINE} ${SK_WIDTH.w90}`} />
                <span className={`${SK_LINE} ${SK_WIDTH.w40}`} />
              </li>
            ))}
          </>
        )}
        {!loading && items.length === 0 && !refreshing && (
          <li className="px-5 py-8 text-center text-small text-sub">{emptyText}</li>
        )}
        {items.map((req) => (
          <li key={req.id} className="last:[&>button]:border-b-0">
            <button
              type="button"
              className={`ui-press ui-focus block w-full cursor-pointer border-b border-row-line px-5 py-3 text-left font-sans text-ink transition-colors duration-[var(--motion-hover)] ease-color ${
                activeId === req.id
                  ? 'bg-accent shadow-[inset_2px_0_0_var(--primary)]'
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
                    {moneyOrDash(req.totalCostSatang)}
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
        {!loading && (hasMore || capped) && (
          <li className="flex min-h-10 items-center justify-between gap-3 border-t border-row-line px-5 py-1.5">
            <span className={PANEL_COUNT}>
              {num(items.length)} / {num(total)}
            </span>
            {hasMore ? (
              <button
                type="button"
                className={btn('ghost', 'sm')}
                disabled={loadingMore}
                onClick={onLoadMore}
              >
                {loadingMore ? 'กำลังโหลด…' : 'โหลดเพิ่ม'}
              </button>
            ) : (
              <span className="text-caption text-sub">ระบุสถานะหรือคำค้นให้แคบลง</span>
            )}
          </li>
        )}
      </ul>
    </section>
  );
}
