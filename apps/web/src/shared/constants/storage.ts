/** Browser storage keys shared by the API client, theme store and pre-paint script. */
export const STORAGE_KEYS = {
  token: 'erpkae-token',
  theme: 'erpkae-theme',
} as const;

/** Fired by the API client when the server rejects the current session. */
export const UNAUTHORIZED_EVENT = 'erpkae:unauthorized';
