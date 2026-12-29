import { ApiError } from '@/shared/lib/apiClient';

/** Turn an unknown thrown value into a message safe to show in the UI. */
export const errorMessage = (error: unknown, fallback: string): string =>
  // fetch() rejects with a TypeError when the API cannot be reached; that text is not for users.
  error instanceof TypeError ? fallback : error instanceof Error ? error.message : fallback;

/** True when the server answered but refused (4xx/5xx), as opposed to the API being unreachable. */
export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;
