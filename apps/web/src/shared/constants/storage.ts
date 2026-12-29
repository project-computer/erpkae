/** Browser storage keys shared by the theme store and the pre-paint script. The session is an HttpOnly cookie and is never stored here. */
export const STORAGE_KEYS = {
  theme: 'erpkae-theme',
  /** The project the user last worked in; a UI preference, not a permission. */
  project: 'erpkae-project',
} as const;

/** Fired by the API client when the server reports that the current session is no longer valid. */
export const UNAUTHORIZED_EVENT = 'erpkae:unauthorized';
