import type { InventoryItem, Project, Requisition, User } from './types';

const BASE = '/api';
const TOKEN_KEY = 'erpkae-token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token: string | null) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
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
    window.dispatchEvent(new Event('erpkae:unauthorized'));
  }
  if (!res.ok) throw new Error(data?.message ?? `คำขอล้มเหลว (${res.status})`);
  return data as T;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => request<User>('/auth/me'),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),

  projects: () => request<Project[]>('/projects'),
  inventory: () => request<InventoryItem[]>('/inventory'),
  requisitions: () => request<Requisition[]>('/requisitions'),

  createRequisition: (body: { projectId: string; taskId: string; itemId: string; qty: number }) =>
    request<Requisition>('/requisitions', { method: 'POST', body: JSON.stringify(body) }),
  approve: (id: string) => request<Requisition>(`/requisitions/${id}/approve`, { method: 'POST' }),
  reject: (id: string) => request<Requisition>(`/requisitions/${id}/reject`, { method: 'POST' }),
  issue: (id: string) => request<Requisition>(`/requisitions/${id}/issue`, { method: 'POST' }),

  addTask: (projectId: string, body: { name: string; budget: number; durationDays?: number }) =>
    request<Project>(`/projects/${projectId}/tasks`, { method: 'POST', body: JSON.stringify(body) }),
  addInventory: (body: { name: string; unit: string; stock: number; unitPrice: number }) =>
    request<InventoryItem>('/inventory', { method: 'POST', body: JSON.stringify(body) }),
  updateProgress: (taskId: string, delta: number) =>
    request(`/tasks/${taskId}/progress`, { method: 'PATCH', body: JSON.stringify({ delta }) }),
};
