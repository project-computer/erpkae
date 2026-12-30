/** 4px-based spacing scale. Every gap, padding, and margin is a step on it. */
export const spacing = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;

/**
 * Small, crisp radii for controls with softer cards: 4-6px controls, 9px nav
 * items, 12px panels and cards, 14px dialogs, full pills.
 */
export const radius = {
  sm: 4,
  control: 6,
  nav: 9,
  container: 12,
  hero: 12,
  dialog: 14,
  pill: 999,
} as const;

export const layout = {
  sidebar: 256,
  sidebarCollapsed: 64,
  topbar: 64,
  contentMax: 1480,
  pagePad: 32,
  pagePadMobile: 16,
} as const;
