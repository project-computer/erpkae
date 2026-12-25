/** Turn an unknown thrown value into a message safe to show in the UI. */
export const errorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;
