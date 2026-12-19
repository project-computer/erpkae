import { dark, light, type SemanticTheme } from './semantic.ts';

export const themes = { light, dark } as const;

export type ThemeName = keyof typeof themes;
export type ThemeMode = ThemeName | 'system';
export type AppTheme = SemanticTheme;

/** Resolve the user's preference (which may be `system`) to a concrete theme. */
export function resolveTheme(mode: ThemeMode, system: ThemeName): AppTheme {
  return themes[mode === 'system' ? system : mode];
}
