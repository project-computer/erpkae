import { layout, radius } from './spacing.ts';
import { motion } from './motion.ts';
import { dark, light, type SemanticTheme } from './semantic.ts';
import { typography } from './typography.ts';

const kebab = (key: string) => key.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

const colorBlock = (theme: SemanticTheme, indent: string) =>
  Object.entries(theme)
    .map(([key, value]) => `${indent}--${kebab(key)}: ${value};`)
    .join('\n');

/**
 * The web stylesheet's variable layer. apps/web maps these onto Tailwind
 * utilities with `@theme inline`; nothing else reads them by raw name.
 */
export function webCss(): string {
  const out: string[] = [
    '/* GENERATED from packages/design-tokens. Do not edit.',
    '   Regenerate: pnpm tokens */',
    ':root {',
    '  color-scheme: light;',
    colorBlock(light, '  '),
  ];

  for (const [role, style] of Object.entries(typography.scale)) {
    out.push(
      // rem so the reader's browser font size still applies
      `  --type-${role}: ${Math.round((style.size / 16) * 10000) / 10000}rem;`,
      `  --leading-${role}: ${style.lineHeight};`,
      `  --weight-${role}: ${style.weight};`,
      `  --tracking-${role}: ${style.tracking};`
    );
  }

  out.push(
    `  --ff-sans: ${typography.family.sans};`,
    `  --ff-mono: ${typography.family.mono};`,
    `  --r-sm: ${radius.sm}px;`,
    `  --r-control: ${radius.control}px;`,
    `  --r-nav: ${radius.nav}px;`,
    `  --r-container: ${radius.container}px;`,
    `  --r-hero: ${radius.hero}px;`,
    `  --r-dialog: ${radius.dialog}px;`,
    `  --r-pill: ${radius.pill}px;`,
    `  --sidebar-w: ${layout.sidebar}px;`,
    `  --sidebar-w-collapsed: ${layout.sidebarCollapsed}px;`,
    `  --topbar-h: ${layout.topbar}px;`,
    `  --content-max: ${layout.contentMax}px;`,
    `  --page-pad: ${layout.pagePad}px;`,
    `  --page-pad-mobile: ${layout.pagePadMobile}px;`,
    `  --motion-press-down: ${motion.pressDown};`,
    `  --motion-release: ${motion.release};`,
    `  --motion-hover: ${motion.hover};`,
    `  --motion-focus: ${motion.focus};`,
    `  --motion-state: ${motion.state};`,
    `  --motion-enter: ${motion.enter};`,
    `  --motion-ease-standard: ${motion.easeStandard};`,
    `  --motion-ease-color: ${motion.easeColor};`,
    '}',
    '',
    "html[data-theme='dark'] {",
    '  color-scheme: dark;',
    colorBlock(dark, '  '),
    '}',
    ''
  );

  return out.join('\n');
}
