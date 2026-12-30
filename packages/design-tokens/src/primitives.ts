/**
 * Primitive palette: raw values only. Nothing in an app imports these directly;
 * semantic roles in `semantic.ts` are the contract.
 *
 * Warm stone neutrals and near-black ink are the brand and action colours;
 * green confirms stock and success, amber warns, red rejects and teal-sky
 * informs. Status hues stay distinct from the ink accent so a green check
 * always reads as "done", never as navigation chrome.
 */
export const palette = {
  white: '#FFFFFF',

  stone: {
    0: '#FFFFFF',
    50: '#F7F6F2',
    75: '#F1EFE9',
    100: '#EFECE5',
    200: '#E7E3DA',
    250: '#E0DCD2',
    300: '#CFCAC0',
    400: '#B5AFA3',
    450: '#9C9589',
    500: '#8A8478',
    550: '#6F6A60',
    600: '#5E594F',
    700: '#49453D',
    800: '#302D27',
    825: '#272420',
    850: '#22201C',
    875: '#1D1B18',
    900: '#191815',
    925: '#151412',
    950: '#11100E',
  },

  ink: {
    50: '#F5F2EB',
    100: '#E4E0D6',
    700: '#1D1B18',
    750: '#34312B',
    800: '#0F0E0C',
    900: '#171614',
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
