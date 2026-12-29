/* Shared Tailwind utility recipes for data tables and their mobile record cards. */

export const TABLE_WRAP = 'overflow-x-auto';
export const TABLE =
  'w-full border-collapse text-small [&_th:first-child]:pl-6 [&_th:last-child]:pr-6 [&_td:first-child]:pl-6 [&_td:last-child]:pr-6';
const TH_BASE =
  'border-b border-line px-4 py-2.5 text-label font-medium whitespace-nowrap text-sub';
export const TH = `${TH_BASE} text-left`;
export const TH_NUM = `${TH_BASE} text-right tabular-nums`;
export const TH_ACTIONS = `${TH_BASE} w-24 text-right`;
export const TD = 'border-b border-line px-4 py-3 align-middle';
export const TABLE_BODY = '[&>tr:last-child>td]:border-b-0';
export const NUM = 'text-right whitespace-nowrap tabular-nums';
export const ACTIONS_COL = 'w-24 text-right';
/** For rows with two worded actions side by side (for example reset password + deactivate). */
export const ACTIONS_COL_WIDE = 'w-52 text-right';
export const ROW_ACTIONS = 'flex justify-end gap-1.5';
export const MINI =
  'ui-press ui-focus h-[26px] min-w-[34px] cursor-pointer rounded-md border border-line-strong bg-surface px-2 font-mono text-caption font-medium whitespace-nowrap text-ink max-mobile:h-8';

export const DATA_CARD = 'border-b border-line px-6 py-4 last:border-b-0';
export const DATA_CARD_TOP = 'flex items-center justify-between gap-2';
export const DATA_CARD_NAME = 'text-small font-semibold';
export const DATA_CARD_ROW =
  'mt-1 flex items-baseline justify-between gap-2 text-caption text-sub';
