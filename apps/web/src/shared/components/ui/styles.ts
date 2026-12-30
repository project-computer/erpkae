/*
 * Shared Tailwind utility recipes for generic UI primitives.
 * Values come from DESIGN.md / tokens.generated.css; page and component JSX compose these
 * strings with inline utilities for one-off layout.
 */

export const MONO = 'font-mono tabular-nums';

export const ICON =
  'shrink-0 fill-none stroke-current [stroke-width:1.5] [stroke-linecap:round] [stroke-linejoin:round]';

/* ── Skeletons ─────────────────────────────────────────────────────────── */
export const SKELETON = 'block animate-skeleton rounded-sm bg-muted';
export const SK_LINE = `${SKELETON} mb-1.5 h-2.5`;
export const SK_BLOCK = `${SKELETON} mt-3 h-[120px]`;
export const SK_WIDTH = {
  w40: 'w-2/5',
  w60: 'w-3/5',
  w70: 'w-[70%]',
  w90: 'w-[90%]',
} as const;

/* ── Buttons ───────────────────────────────────────────────────────────── */
const BTN_BASE =
  'ui-press ui-focus inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] border font-sans text-[13px] font-semibold leading-none disabled:cursor-not-allowed disabled:opacity-50 max-mobile:min-h-11';

const BTN_SIZE = {
  sm: 'h-8 px-3',
  md: 'h-9 px-4',
  lg: 'h-10 px-5 text-sm',
} as const;

const BTN_VARIANT = {
  primary: 'border-transparent bg-action text-on-action hover:bg-action-hover active:bg-action-active',
  secondary: 'border-line bg-surface text-ink hover:border-line-strong hover:bg-muted',
  ghost: 'border-transparent bg-transparent text-sub hover:bg-accent hover:text-on-accent',
  'quiet-danger': 'border-transparent bg-transparent text-danger hover:bg-danger-soft',
  danger:
    'border-transparent bg-danger-soft text-danger hover:border-[color-mix(in_srgb,var(--destructive)_35%,transparent)]',
  positive: 'border-transparent bg-positive text-on-positive',
  alert:
    'border-[color-mix(in_srgb,var(--destructive)_30%,transparent)] bg-surface text-danger hover:bg-danger-soft',
} as const;

export type BtnVariant = keyof typeof BTN_VARIANT;
export type BtnSize = keyof typeof BTN_SIZE;

export function btn(variant: BtnVariant, size: BtnSize = 'md') {
  return `${BTN_BASE} ${BTN_SIZE[size]} ${BTN_VARIANT[variant]}`;
}

/* ── Panels & page frames ───────────────────────────────────────────────── */
export const PANEL =
  'min-w-0 rounded-[16px] border border-line bg-surface shadow-[0_1px_2px_rgb(15_23_42/0.04),0_12px_32px_-20px_rgb(15_23_42/0.18)]';
export const PANEL_HEAD =
  'flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6';
export const PANEL_TITLE = 'text-[15px] font-bold tracking-[-0.01em] text-ink';
export const PANEL_COUNT =
  'inline-flex min-w-6 items-center justify-center rounded-pill border border-line bg-raised px-2 py-0.5 font-mono text-[11px] font-semibold text-sub tabular-nums';
export const PANEL_BODY = 'px-5 py-5 sm:px-6';

/* ── Status, meter, metadata ────────────────────────────────────────────── */
export const STATUS =
  'inline-flex items-center gap-[5px] whitespace-nowrap text-caption font-semibold leading-[1.4] text-ink';
export const STATUS_MARK = 'font-mono text-[10px] leading-none';
export const STATUS_TONE = {
  warm: 'text-warm',
  danger: 'text-danger',
  success: 'text-success',
  neutral: 'text-sub',
  info: 'text-info',
} as const;

/* ── Dialogs ────────────────────────────────────────────────────────────── */
export const MODAL =
  'ui-pop-in m-auto w-[min(480px,calc(100vw_-_32px))] max-w-none border-0 bg-transparent p-0 text-ink backdrop:bg-[var(--overlay)]';
export const MODAL_FORM = 'max-mobile:h-dvh max-mobile:w-screen max-mobile:max-h-none';
export const MODAL_CARD =
  'flex max-h-[min(85dvh,720px)] flex-col gap-3.5 overflow-auto overscroll-contain rounded-dialog border border-line bg-surface p-5 text-ink shadow-pop [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent]';
export const MODAL_CARD_FORM = `${MODAL_CARD} max-mobile:min-h-dvh max-mobile:rounded-none max-mobile:border-0`;
export const MODAL_HEAD = 'flex items-start justify-between gap-3';
export const MODAL_TITLE = 'text-h1 font-semibold text-balance';
export const MODAL_DESC = 'text-small text-sub text-pretty';
export const MODAL_ACTIONS = 'mt-1 flex justify-end gap-2';
export const CONFIRM_ROWS = 'flex flex-col rounded-control border border-line bg-canvas px-3';
export const CONFIRM_ROW =
  'flex items-baseline justify-between gap-3 border-b border-row-line py-2 text-small last:border-b-0';

/* ── Toasts ─────────────────────────────────────────────────────────────── */
export const TOAST_STACK =
  'fixed right-4 bottom-4 z-[60] flex max-w-[min(360px,calc(100vw_-_32px))] flex-col gap-2 max-mobile:right-4 max-mobile:bottom-4 max-mobile:left-4 max-mobile:max-w-none';
export const TOAST =
  'flex animate-toast items-start gap-2 rounded-container border border-line bg-surface px-3.5 py-3 text-small shadow-pop';
export const TOAST_MARK = 'font-mono font-bold leading-[1.4]';
export const TOAST_TONE = {
  success: 'text-success',
  danger: 'text-danger',
} as const;
