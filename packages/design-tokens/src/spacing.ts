/** 4px-based spacing scale. Every gap, padding, and margin is a step on it. */
export const spacing = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64] as const;

export const radius = {
  control: 8,
  container: 10,
  hero: 12,
  dialog: 12,
  pill: 999,
} as const;

export const layout = {
  sidebar: 240,
  sidebarCollapsed: 64,
  topbar: 52,
  contentMax: 1400,
  pagePad: 32,
  pagePadMobile: 16,
} as const;
