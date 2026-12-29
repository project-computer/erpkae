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
  background: palette.slate[50],
  foreground: palette.slate[900],
  surface: palette.slate[0],
  surfaceRaised: palette.slate[100],
  surfaceMuted: palette.slate[200],
  surfaceElevated: palette.slate[0],
  border: palette.slate[250],
  borderStrong: palette.slate[500],
  rowBorder: palette.slate[75],
  theadBg: palette.slate[100],
  mutedForeground: palette.slate[600],
  faint: palette.slate[550],
  primary: palette.blue[700],
  primaryHover: palette.blue[750],
  primaryActive: palette.blue[800],
  primaryForeground: palette.white,
  accent: palette.blue[50],
  accentForeground: palette.blue[850],
  signal: palette.blue[700],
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
  focusRing: palette.blue[700],
  overlay: 'rgb(13 20 27 / 0.45)',
};

export const dark: SemanticTheme = {
  background: palette.slate[950],
  foreground: palette.slate[50],
  surface: palette.slate[900],
  surfaceRaised: palette.slate[875],
  surfaceMuted: palette.slate[850],
  surfaceElevated: palette.slate[875],
  border: palette.slate[800],
  borderStrong: palette.slate[500],
  rowBorder: palette.slate[825],
  theadBg: palette.slate[925],
  mutedForeground: palette.slate[400],
  faint: palette.slate[480],
  primary: palette.blue[600],
  primaryHover: palette.blue[650],
  primaryActive: palette.blue[675],
  primaryForeground: palette.white,
  accent: palette.blue[900],
  accentForeground: palette.blue[200],
  signal: palette.blue[400],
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
  focusRing: palette.blue[400],
  overlay: 'rgb(0 0 0 / 0.6)',
};
