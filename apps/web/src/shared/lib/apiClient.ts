import { UNAUTHORIZED_EVENT } from '@/shared/constants/storage';

/** `…/api`: every call appends its path. In production this is the API's own origin. */
const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '');
/** `GET /health` sits next to `/api`, not inside it. */
export const HEALTH_URL = `${BASE.replace(/\/api$/, '')}/health`;

/** A failed API call. `message` is the server's Thai message, safe to show as is. */
export class ApiError extends Error {
  /** HTTP status; 400 = the request was refused, 401 = no session, 403 = not allowed, 409 = a business rule. */
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Sessions moved from localStorage to an HttpOnly cookie. Forget the token an older build stored;
// the server no longer accepts it as a cookie and it must not linger in the browser.
try {
  localStorage.removeItem('erpkae-token');
} catch {
  /* storage unavailable: nothing to clean up */
}

const isMessage = (value: unknown): value is { message?: string } =>
  typeof value === 'object' && value !== null && 'message' in value;

/**
 * Calls the API. The session lives in an HttpOnly cookie that the API sets on login, so this code
 * never holds a token: the browser attaches the cookie. `credentials: 'include'` is required
 * because in production the web app and the API are different origins.
 *
 * A 401 means the session is missing or expired and sends the user back to the login card — except
 * on the two auth routes, where it is simply a wrong answer and must not look like a logout.
 */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      // Only a request with a body declares a content type: without it a GET is a "simple"
      // request and the browser skips the CORS preflight round trip in production.
      ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  const data = (await res.json().catch(() => null)) as unknown;
  const ownAuthRoute = path === '/auth/login' || path === '/auth/password';

  if (res.status === 401 && !ownAuthRoute) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
  if (!res.ok) {
    throw new ApiError(res.status, isMessage(data) && data.message ? data.message : `คำขอล้มเหลว (${res.status})`);
  }
  return data as T;
}

/** Calls a full URL with the same session and error handling (used for `GET /health`). */
export const requestUrl = <T>(url: string): Promise<T> =>
  fetch(url, { credentials: 'include' })
    .then(async (res) => {
      const data = (await res.json().catch(() => null)) as unknown;
      if (!res.ok) throw new ApiError(res.status, `คำขอล้มเหลว (${res.status})`);
      return data as T;
    });
