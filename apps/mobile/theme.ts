import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { radius, themes, typography, type SemanticTheme, type ThemeMode } from '@erpkae/design-tokens';
import { useErpStore } from './store/useErpStore';

export type ThemeName = 'light' | 'dark';
export type { ThemeMode };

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
  subStrong: string;
  border: string;
  borderStrong: string;
  accent: string;
  accentStrong: string;
  action: string;
  onAction: string;
  positive: string;
  onPositive: string;
  warm: string;
  warmSoft: string;
  sageSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  radius: typeof radius;
  type: typeof typography.scale;
}

export function buildTheme(name: ThemeName): AppTheme {
  const t: SemanticTheme = themes[name];
  return {
    name,
    bg: t.background,
    card: t.surface,
    raised: t.surfaceRaised,
    muted: t.surfaceMuted,
    ink: t.foreground,
    sub: t.mutedForeground,
    subStrong: t.mutedForeground,
    border: t.border,
    borderStrong: t.borderStrong,
    accent: t.accent,
    accentStrong: t.success,
    action: t.primary,
    onAction: t.primaryForeground,
    positive: t.positive,
    onPositive: t.positiveForeground,
    warm: t.warning,
    warmSoft: t.warningSoft,
    sageSoft: t.successSoft,
    danger: t.destructive,
    dangerSoft: t.destructiveSoft,
    info: t.info,
    infoSoft: t.infoSoft,
    overlay: t.overlay,
    radius,
    type: typography.scale,
  };
}

/** Current theme: the user's mode (light/dark/system) resolved against the OS scheme. */
export function useAppTheme(): AppTheme {
  const mode = useErpStore((s) => s.themeMode);
  const system = useColorScheme();
  const name: ThemeName = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  return useMemo(() => buildTheme(name), [name]);
}
