import { STORAGE_KEYS, UNAUTHORIZED_EVENT } from '@/shared/constants/storage';

const BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';
const TOKEN_KEY = STORAGE_KEYS.token;

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token: string | null) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  const data = (await res.json().catch(() => null)) as { message?: string } | null;
  if (res.status === 401) {
    setToken(null);
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
  if (!res.ok) throw new Error(data?.message ?? `คำขอล้มเหลว (${res.status})`);
  return data as T;
}
