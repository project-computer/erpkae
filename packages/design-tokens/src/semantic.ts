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
  mutedForeground: string;
  primary: string;
  primaryForeground: string;
  accent: string;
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
  background: palette.sage[50],
  foreground: palette.sage[900],
  surface: palette.sage[0],
  surfaceRaised: palette.sage[100],
  surfaceMuted: palette.sage[200],
  surfaceElevated: palette.sage[0],
  border: palette.sage[250],
  borderStrong: palette.sage[500],
  mutedForeground: palette.sage[600],
  primary: palette.sage[900],
  primaryForeground: palette.sage[0],
  accent: palette.green[500],
  positive: palette.green[700],
  positiveForeground: palette.sage[0],
  success: palette.green[700],
  successSoft: palette.green[50],
  warning: palette.ochre[700],
  warningSoft: palette.ochre[50],
  destructive: palette.red[700],
  destructiveSoft: palette.red[50],
  info: palette.blue[600],
  infoSoft: palette.blue[50],
  focusRing: palette.green[700],
  overlay: 'rgb(20 22 15 / 0.45)',
};

export const dark: SemanticTheme = {
  background: palette.sage[975],
  foreground: palette.sage[50],
  surface: palette.sage[950],
  surfaceRaised: palette.sage[900],
  surfaceMuted: palette.sage[850],
  surfaceElevated: palette.sage[950],
  border: palette.sage[800],
  borderStrong: palette.sage[500],
  mutedForeground: palette.sage[400],
  primary: palette.sage[50],
  primaryForeground: palette.sage[900],
  accent: palette.green[400],
  positive: palette.green[400],
  positiveForeground: palette.sage[950],
  success: palette.green[300],
  successSoft: palette.green[950],
  warning: palette.ochre[500],
  warningSoft: palette.ochre[950],
  destructive: palette.red[500],
  destructiveSoft: palette.red[950],
  info: palette.blue[400],
  infoSoft: palette.blue[950],
  focusRing: palette.green[300],
  overlay: 'rgb(0 0 0 / 0.6)',
};
