import { palette } from './primitives.ts';

/**
 * Semantic color roles. Every role exists in every theme; a component never
 * reads a primitive or a raw hex.
 */
export interface SemanticTheme {
  background: string;
  foreground: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  surfaceElevated: string;
  border: string;
  borderStrong: string;
  rowBorder: string;
  theadBg: string;
  mutedForeground: string;
  faint: string;
  primary: string;
  primaryHover: string;
  primaryActive: string;
  primaryForeground: string;
  accent: string;
  accentForeground: string;
  signal: string;
  positive: string;
  positiveForeground: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  destructive: string;
  destructiveSoft: string;
  info: string;
  infoSoft: string;
  focusRing: string;
  overlay: string;
}

export const light: SemanticTheme = {
  background: palette.stone[50],
  foreground: palette.ink[700],
  surface: palette.stone[0],
  surfaceRaised: palette.stone[75],
  surfaceMuted: palette.stone[200],
  surfaceElevated: palette.stone[0],
  border: palette.stone[250],
  borderStrong: palette.stone[500],
  rowBorder: palette.stone[100],
  theadBg: palette.stone[100],
  mutedForeground: palette.stone[600],
  faint: palette.stone[550],
  primary: palette.ink[700],
  primaryHover: palette.ink[750],
  primaryActive: palette.ink[800],
  primaryForeground: palette.white,
  accent: palette.stone[75],
  accentForeground: palette.ink[700],
  signal: palette.ink[700],
  positive: palette.green[700],
  positiveForeground: palette.white,
  success: palette.green[700],
  successSoft: palette.green[50],
  warning: palette.amber[700],
  warningSoft: palette.amber[50],
  destructive: palette.red[700],
  destructiveSoft: palette.red[50],
  info: palette.sky[700],
  infoSoft: palette.sky[50],
  focusRing: palette.ink[700],
  overlay: 'rgb(18 17 15 / 0.45)',
};

export const dark: SemanticTheme = {
  background: palette.stone[950],
  foreground: palette.ink[50],
  surface: palette.stone[900],
  surfaceRaised: palette.stone[850],
  surfaceMuted: palette.stone[825],
  surfaceElevated: palette.stone[850],
  border: palette.stone[800],
  borderStrong: palette.stone[500],
  rowBorder: palette.stone[850],
  theadBg: palette.stone[925],
  mutedForeground: palette.stone[400],
  faint: palette.stone[450],
  primary: palette.ink[50],
  primaryHover: palette.white,
  primaryActive: palette.ink[100],
  primaryForeground: palette.ink[900],
  accent: palette.stone[800],
  accentForeground: palette.ink[50],
  signal: palette.ink[50],
  positive: palette.green[700],
  positiveForeground: palette.white,
  success: palette.green[400],
  successSoft: palette.green[950],
  warning: palette.amber[500],
  warningSoft: palette.amber[950],
  destructive: palette.red[500],
  destructiveSoft: palette.red[950],
  info: palette.sky[400],
  infoSoft: palette.sky[950],
  focusRing: palette.ink[50],
  overlay: 'rgb(0 0 0 / 0.6)',
};
