/*
 * Shared Tailwind utility recipes for generic UI primitives.
 * Values come from DESIGN.md / tokens.generated.css; page and component JSX compose these
 * strings with inline utilities for one-off layout.
 */

export const MONO = 'font-mono tabular-nums';

export const ICON =
  'shrink-0 fill-none stroke-current [stroke-width:1.5] [stroke-linecap:round] [stroke-linejoin:round]';

/* ── Skeletons ─────────────────────────────────────────────────────────── */
export const SKELETON = 'block animate-skeleton rounded-[4px] bg-muted';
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
  'ui-press ui-focus inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-control border font-sans text-label leading-none disabled:cursor-not-allowed disabled:opacity-45 max-mobile:min-h-11';

const BTN_SIZE = {
  sm: 'h-7 px-2.5',
  md: 'h-8 px-3',
  lg: 'h-9 px-3.5',
} as const;

const BTN_VARIANT = {
  primary: 'border-transparent bg-action text-on-action',
  secondary: 'border-line-strong bg-surface text-ink',
  ghost: 'border-transparent bg-transparent text-sub hover:bg-muted hover:text-ink',
  'quiet-danger': 'border-transparent bg-transparent text-danger hover:bg-danger-soft',
  danger: 'border-transparent bg-danger text-surface',
  positive: 'border-transparent bg-positive text-on-positive',
  alert:
    'border-[color-mix(in_srgb,var(--destructive)_30%,transparent)] bg-surface text-danger',
} as const;

export type BtnVariant = keyof typeof BTN_VARIANT;
export type BtnSize = keyof typeof BTN_SIZE;

export function btn(variant: BtnVariant, size: BtnSize = 'md') {
  return `${BTN_BASE} ${BTN_SIZE[size]} ${BTN_VARIANT[variant]}`;
}

/* ── Panels & page frames ──────────────────────────────────────────────── */
export const PANEL = 'min-w-0 rounded-container border border-line bg-surface';
export const PANEL_HEAD = 'flex items-center justify-between gap-3 px-6 pt-5 pb-2';
export const PANEL_TITLE = 'text-h2';
export const PANEL_COUNT = 'font-mono text-caption text-sub tabular-nums';
export const PANEL_BODY = 'px-6 pt-1 pb-6';

/* ── Status, meter, metadata ───────────────────────────────────────────── */
export const STATUS =
  'inline-flex items-center gap-[5px] whitespace-nowrap text-caption font-semibold leading-[1.4] text-ink';
export const STATUS_MARK = 'text-[9px] leading-none';
export const STATUS_TONE = {
  warm: 'text-warm',
  danger: 'text-danger',
  success: 'text-sage-strong',
  neutral: 'text-sub',
  info: 'text-info',
} as const;

/* ── Dialogs ───────────────────────────────────────────────────────────── */
export const MODAL =
  'ui-pop-in m-auto w-[min(460px,calc(100vw_-_32px))] max-w-none border-0 bg-transparent p-0 text-ink backdrop:bg-[var(--overlay)]';
export const MODAL_FORM = 'max-mobile:h-dvh max-mobile:w-screen max-mobile:max-h-none';
export const MODAL_CARD =
  'flex max-h-[min(85dvh,720px)] flex-col gap-3.5 overflow-auto overscroll-contain rounded-dialog border border-line bg-surface p-5 text-ink shadow-pop [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent]';
export const MODAL_CARD_FORM =
  `${MODAL_CARD} max-mobile:min-h-dvh max-mobile:rounded-none max-mobile:border-0`;
export const MODAL_HEAD = 'flex items-start justify-between gap-3';
export const MODAL_TITLE = 'text-h1 font-semibold text-balance';
export const MODAL_DESC = 'text-small text-sub text-pretty';
export const MODAL_ACTIONS = 'mt-1 flex justify-end gap-2';
export const CONFIRM_ROWS = 'flex flex-col border-t border-line';
export const CONFIRM_ROW =
  'flex items-baseline justify-between gap-3 border-b border-line py-[7px] text-small';

/* ── Toasts ────────────────────────────────────────────────────────────── */
export const TOAST_STACK =
  'fixed right-4 bottom-4 z-[60] flex max-w-[min(360px,calc(100vw_-_32px))] flex-col gap-2 max-lg:right-4 max-lg:bottom-[calc(70px_+_env(safe-area-inset-bottom))] max-lg:left-4 max-lg:max-w-none';
export const TOAST =
  'flex animate-toast items-start gap-2 rounded-control border border-line bg-surface px-3 py-2.5 text-small shadow-pop';
export const TOAST_MARK = 'font-mono font-bold leading-[1.4]';
export const TOAST_TONE = {
  success: 'text-sage-strong',
  danger: 'text-danger',
} as const;
