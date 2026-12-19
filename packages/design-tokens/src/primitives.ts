/**
 * Primitive palette: raw values only. Nothing in an app imports these directly;
 * semantic roles in `semantic.ts` are the contract.
 *
 * The sage ladder is the neutral family (warm-green grey). green is the brand
 * accent, ochre warns, red rejects, blue informs.
 */
export const palette = {
  white: '#FFFFFF',
  black: '#0F110A',

  sage: {
    0: '#FFFFFF',
    50: '#F3F6F2',
    100: '#FAFBF8',
    200: '#E8EDE7',
    250: '#E2E7E0',
    300: '#C9D0C4',
    400: '#A4A99A',
    500: '#8A9183',
    600: '#6B6F63',
    700: '#4F5647',
    800: '#343A2B',
    850: '#2B2F22',
    900: '#222415',
    950: '#1B1E15',
    975: '#14160F',
  },

  green: {
    50: '#EFF4EC',
    100: '#E3EBDD',
    300: '#B4CC8A',
    400: '#93AB68',
    500: '#758952',
    600: '#627A43',
    700: '#4F6B33',
    800: '#3F5629',
    950: '#232B1B',
  },

  ochre: {
    50: '#FBF5EE',
    400: '#E3B67E',
    500: '#DBA25C',
    600: '#B87B3B',
    700: '#99642C',
    800: '#7A4F22',
    950: '#2E2517',
  },

  red: {
    50: '#FDF2F1',
    400: '#EE8F80',
    500: '#E57866',
    600: '#C9483A',
    700: '#B9382C',
    800: '#8F2A21',
    950: '#35201C',
  },

  blue: {
    50: '#EEF4F8',
    400: '#8FB8D6',
    600: '#3A6B8A',
    700: '#2E5670',
    950: '#1B2730',
  },
} as const;
