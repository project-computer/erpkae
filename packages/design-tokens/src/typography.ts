export interface TypeStyle {
  size: number;
  lineHeight: number;
  weight: 400 | 500 | 600 | 700;
  tracking: string;
}

/**
 * One family per voice, a closed compact scale for a data-dense console. The
 * base size is 13px so tables, forms and navigation stay scannable; line heights
 * leave room for Thai vowels and tone marks above and below the base glyphs.
 * Nothing renders below 12px.
 */
export const typography = {
  family: {
    sans: "'LINE Seed Sans TH', 'Noto Sans Thai', ui-sans-serif, system-ui, sans-serif",
    mono: "ui-monospace, 'Cascadia Mono', 'SF Mono', Menlo, Consolas, monospace",
  },
  scale: {
    hero: { size: 28, lineHeight: 1.15, weight: 700, tracking: '-0.02em' },
    display: { size: 20, lineHeight: 1.3, weight: 600, tracking: '-0.02em' },
    h1: { size: 16, lineHeight: 1.4, weight: 600, tracking: '-0.01em' },
    h2: { size: 14, lineHeight: 1.45, weight: 600, tracking: '-0.005em' },
    body: { size: 13, lineHeight: 1.5, weight: 400, tracking: '0' },
    small: { size: 13, lineHeight: 1.5, weight: 400, tracking: '0' },
    label: { size: 12, lineHeight: 1.35, weight: 600, tracking: '0' },
    caption: { size: 12, lineHeight: 1.5, weight: 400, tracking: '0' },
  } satisfies Record<string, TypeStyle>,
} as const;
