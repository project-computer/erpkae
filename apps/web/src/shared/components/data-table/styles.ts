/* Shared Tailwind utility recipes for data tables and their mobile record cards. */

export const TABLE_WRAP = 'overflow-x-auto';
export const TABLE =
  'w-full border-collapse text-small [&_th:first-child]:pl-5 [&_th:last-child]:pr-5 [&_td:first-child]:pl-5 [&_td:last-child]:pr-5';
const TH_BASE =
  'border-b border-line bg-thead px-3.5 py-2 text-label font-medium whitespace-nowrap text-sub';
export const TH = `${TH_BASE} text-left`;
export const TH_NUM = `${TH_BASE} text-right tabular-nums`;
export const TH_ACTIONS = `${TH_BASE} w-24 text-right`;
export const TD = 'border-b border-row-line px-3.5 py-2.5 align-middle';
export const TABLE_BODY =
  '[&>tr]:transition-colors [&>tr:hover]:bg-raised [&>tr:last-child>td]:border-b-0';
export const NUM = 'text-right whitespace-nowrap tabular-nums';
export const ACTIONS_COL = 'w-24 text-right';
/** For rows with two worded actions side by side (for example reset password + deactivate). */
export const ACTIONS_COL_WIDE = 'w-52 text-right';
export const ROW_ACTIONS = 'flex justify-end gap-1.5';
const MINI_BASE =
  'ui-press ui-focus inline-flex h-7 min-w-[34px] cursor-pointer items-center justify-center gap-1 rounded-control border border-line bg-surface px-2 leading-none whitespace-nowrap text-ink hover:border-line-strong hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45 max-mobile:h-8';
/** Small in-row action with a worded label: the same sans type as every other button. */
export const MINI = `${MINI_BASE} font-sans text-label font-medium`;
/** Small in-row action with a numeric label (-10 / +10); mono keeps the figures aligned. */
export const MINI_NUM = `${MINI_BASE} font-mono text-caption font-medium tabular-nums`;

export const DATA_CARD = 'border-b border-row-line px-5 py-3.5 last:border-b-0';
export const DATA_CARD_TOP = 'flex items-center justify-between gap-2';
export const DATA_CARD_NAME = 'text-small font-semibold';
export const DATA_CARD_ROW =
  'mt-1 flex items-baseline justify-between gap-2 text-caption text-sub';
