export interface TypeStyle {
  size: number;
  lineHeight: number;
  weight: 400 | 500 | 600 | 700;
  tracking: string;
}

/**
 * One family per voice, a closed scale of seven sizes. Line heights are
 * generous because Thai stacks vowels and tone marks above and below the base
 * glyphs. Nothing renders below 12px.
 */
export const typography = {
  family: {
    sans: "'IBM Plex Sans Thai', Tahoma, 'Noto Sans Thai', system-ui, sans-serif",
    mono: "'IBM Plex Mono', ui-monospace, 'Cascadia Mono', Consolas, monospace",
  },
  scale: {
    hero: { size: 34, lineHeight: 1.15, weight: 700, tracking: '-0.02em' },
    display: { size: 28, lineHeight: 1.3, weight: 600, tracking: '-0.02em' },
    h1: { size: 18, lineHeight: 1.4, weight: 600, tracking: '-0.01em' },
    h2: { size: 15, lineHeight: 1.4, weight: 600, tracking: '0' },
    body: { size: 14, lineHeight: 1.55, weight: 400, tracking: '0' },
    small: { size: 13, lineHeight: 1.5, weight: 400, tracking: '0' },
    label: { size: 12, lineHeight: 1.3, weight: 600, tracking: '0' },
    caption: { size: 12, lineHeight: 1.45, weight: 400, tracking: '0' },
  } satisfies Record<string, TypeStyle>,
} as const;
