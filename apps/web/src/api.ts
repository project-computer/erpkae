import type { InventoryItem, Project, Requisition } from './types';

const BASE = '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const data = (await res.json().catch(() => null)) as { message?: string } | null;
  if (!res.ok) throw new Error(data?.message ?? `คำขอล้มเหลว (${res.status})`);
  return data as T;
}

export const api = {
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
