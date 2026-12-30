/* Shared Tailwind utility recipes for data tables and their mobile record cards. */

export const TABLE_WRAP = 'overflow-x-auto';
export const TABLE =
  'w-full border-collapse text-sm [&_th:first-child]:pl-6 [&_th:last-child]:pr-6 [&_td:first-child]:pl-6 [&_td:last-child]:pr-6';
const TH_BASE =
  'border-b border-line bg-thead px-4 py-3 text-[11px] font-semibold tracking-[0.04em] whitespace-nowrap text-sub uppercase';
export const TH = `${TH_BASE} text-left`;
export const TH_NUM = `${TH_BASE} text-right tabular-nums`;
export const TH_ACTIONS = `${TH_BASE} w-28 text-right`;
export const TD = 'border-b border-row-line px-4 py-3.5 align-middle';
export const TABLE_BODY =
  '[&>tr]:transition-colors [&>tr:hover]:bg-raised [&>tr:last-child>td]:border-b-0';
export const NUM = 'text-right whitespace-nowrap tabular-nums';
export const ACTIONS_COL = 'w-28 text-right';
/** For rows with two worded actions side by side (for example reset password + deactivate). */
export const ACTIONS_COL_WIDE = 'w-56 text-right';
export const ROW_ACTIONS = 'flex justify-end gap-2';
const MINI_BASE =
  'ui-press ui-focus inline-flex h-8 min-w-[36px] cursor-pointer items-center justify-center gap-1 rounded-[8px] border border-line bg-surface px-2.5 leading-none whitespace-nowrap text-ink hover:border-line-strong hover:bg-raised disabled:cursor-not-allowed disabled:opacity-45 max-mobile:h-9';
/** Small in-row action with a worded label: the same sans type as every other button. */
export const MINI = `${MINI_BASE} font-sans text-caption font-semibold`;
/** Small in-row action with a numeric label (-10 / +10); mono keeps the figures aligned. */
export const MINI_NUM = `${MINI_BASE} font-mono text-caption font-semibold tabular-nums`;

export const DATA_CARD = 'border-b border-row-line px-5 py-4 last:border-b-0';
export const DATA_CARD_TOP = 'flex items-center justify-between gap-2';
export const DATA_CARD_NAME = 'text-sm font-semibold';
export const DATA_CARD_ROW =
  'mt-1.5 flex items-baseline justify-between gap-2 text-caption text-sub';
