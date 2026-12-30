/* Shared Tailwind utility recipes for form fields, inputs and selects. */

export const FIELD = 'flex min-w-0 flex-col gap-1.5';
export const FIELD_ROW = 'flex flex-wrap gap-2';
export const FIELD_ROW_ITEM = 'min-w-[130px] flex-1';
export const FIELD_QTY = 'max-w-[180px]';
export const FIELD_LABEL = 'text-label font-medium text-sub';

const CONTROL_BASE =
  'ui-field w-full rounded-[10px] border border-line-strong bg-surface font-sans font-normal text-ink placeholder:text-faint max-mobile:h-11 max-mobile:text-[16px]';

export const INPUT = `${CONTROL_BASE} h-10 px-3 text-sm`;
export const SEARCH_INPUT = `${CONTROL_BASE} h-10 pr-3 pl-9 text-sm`;

export const SELECT_TRIGGER =
  'ui-field flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] border border-line-strong bg-surface py-0 pr-2.5 pl-3 text-left font-sans text-sm font-normal text-ink disabled:cursor-not-allowed disabled:opacity-45 max-mobile:h-11 max-mobile:text-[16px]';

/**
 * Quiet variant for a select that sits inside a line of text (the project picker in a page
 * header): it reads as caption text until hovered or opened, and still meets the touch target.
 */
export const SELECT_TRIGGER_QUIET =
  'ui-focus -ml-2 inline-flex h-7 min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-control border-0 bg-transparent px-2 font-sans text-caption font-medium text-sub transition-colors duration-[var(--motion-hover)] ease-color hover:bg-accent hover:text-on-accent aria-expanded:bg-accent aria-expanded:text-on-accent disabled:cursor-not-allowed disabled:opacity-45 max-mobile:h-9';

export const SELECT_PANEL =
  'ui-pop-in fixed inset-auto z-[70] m-0 overflow-y-auto overscroll-contain rounded-[12px] border border-line bg-elevated p-1.5 text-ink shadow-pop [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent]';
export const SELECT_OPTION =
  'flex min-h-[36px] cursor-pointer items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-sm leading-[1.4] select-none max-mobile:min-h-11 max-mobile:text-[16px]';
export const SELECT_EMPTY = 'px-2.5 py-2 text-small text-sub';

export const FORM_GRID = 'flex flex-col gap-3.5';
export const FORM_PREVIEW =
  'flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 rounded-control border border-line bg-canvas px-3 py-2.5 text-small text-sub';
export const PREVIEW_WARN = 'basis-full text-caption font-medium text-danger';
