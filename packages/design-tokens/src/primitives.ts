/**
 * Primitive palette: raw values only. Nothing in an app imports these directly;
 * semantic roles in `semantic.ts` are the contract.
 *
 * The slate ladder is the cool neutral family. Steel blue is the brand and action
 * colour, green confirms stock and success, amber warns, red rejects and sky
 * informs. Status hues are kept distinct from the blue accent so a green check
 * always reads as "done", never as navigation chrome.
 */
export const palette = {
  white: '#FFFFFF',

  slate: {
    0: '#FFFFFF',
    50: '#F6F8FA',
    75: '#EDF1F5',
    100: '#F1F4F7',
    200: '#E9EEF3',
    250: '#E2E8EE',
    300: '#CBD5DF',
    400: '#A7B4C2',
    450: '#9BA9B8',
    480: '#8C9AAA',
    500: '#7A8898',
    550: '#64707E',
    600: '#52606F',
    700: '#43505E',
    800: '#28323D',
    825: '#1E2731',
    850: '#232C36',
    875: '#1B232C',
    900: '#141B22',
    925: '#111820',
    950: '#0E141A',
    975: '#0A0F14',
  },

  blue: {
    50: '#EAF2F9',
    100: '#D5E5F4',
    200: '#B4CFE8',
    300: '#9CC3E3',
    400: '#7FADDA',
    500: '#4F86BD',
    600: '#3E72A5',
    650: '#356592',
    675: '#2C567D',
    700: '#2F5C88',
    750: '#29507A',
    800: '#234568',
    850: '#22486D',
    900: '#1B2C3D',
    950: '#132130',
  },

  green: {
    50: '#ECF6EF',
    300: '#A8D8B8',
    400: '#7FC596',
    500: '#58A977',
    700: '#2E754E',
    800: '#245F3F',
    950: '#13271C',
  },

  amber: {
    50: '#FBF3E7',
    500: '#D9A05B',
    700: '#8F5E1E',
    950: '#2B2114',
  },

  red: {
    50: '#FBEDEC',
    500: '#E0796F',
    700: '#B5403A',
    950: '#301917',
  },

  sky: {
    50: '#E9F4F6',
    400: '#7CC0D0',
    700: '#256677',
    950: '#12262B',
  },
} as const;
