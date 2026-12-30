import { useColorScheme } from 'react-native';
import { radius, themes, typography, type SemanticTheme, type ThemeMode } from '@erpkae/design-tokens';
import { useErpStore } from './store/useErpStore';

export type ThemeName = 'light' | 'dark';
export type { ThemeMode };

/** Bundled LINE Seed Sans TH faces (assets/fonts), loaded once in app/_layout.tsx. */
export const FONT_REGULAR = 'LINESeedSansTH_Rg';
export const FONT_BOLD = 'LINESeedSansTH_Bd';

/**
 * The native face of the shared semantic tokens. Same roles as the web, with
 * short names that read well in StyleSheet objects.
 */
export interface AppTheme {
  name: ThemeName;
  bg: string;
  card: string;
  raised: string;
  muted: string;
  ink: string;
  sub: string;
  faint: string;
  border: string;
  borderStrong: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  onPrimarySoft: string;
  signal: string;
  positive: string;
  onPositive: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  radius: typeof radius;
  type: typeof typography.scale;
}

function buildTheme(name: ThemeName): AppTheme {
  const t: SemanticTheme = themes[name];
  return {
    name,
    bg: t.background,
    card: t.surface,
    raised: t.surfaceRaised,
    muted: t.surfaceMuted,
    ink: t.foreground,
    sub: t.mutedForeground,
    faint: t.faint,
    border: t.border,
    borderStrong: t.borderStrong,
    primary: t.primary,
    onPrimary: t.primaryForeground,
    primarySoft: t.accent,
    onPrimarySoft: t.accentForeground,
    signal: t.signal,
    positive: t.positive,
    onPositive: t.positiveForeground,
    success: t.success,
    successSoft: t.successSoft,
    warning: t.warning,
    warningSoft: t.warningSoft,
    danger: t.destructive,
    dangerSoft: t.destructiveSoft,
    info: t.info,
    infoSoft: t.infoSoft,
    overlay: t.overlay,
    radius,
    type: typography.scale,
  };
}

/** Built once per scheme so theme identity (and dependent memoization) stays stable. */
const APP_THEMES: Record<ThemeName, AppTheme> = {
  light: buildTheme('light'),
  dark: buildTheme('dark'),
};

/** Current theme: the user's mode (light/dark/system) resolved against the OS scheme. */
export function useAppTheme(): AppTheme {
  const mode = useErpStore((s) => s.themeMode);
  const system = useColorScheme();
  const name: ThemeName = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  return APP_THEMES[name];
}
