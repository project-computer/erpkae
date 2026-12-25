import { request } from '@/shared/lib/apiClient';
import type { CreateRequisitionInput, Requisition } from '../types';

export const requisitionsApi = {
  list: () => request<Requisition[]>('/requisitions'),
  create: (body: CreateRequisitionInput) =>
    request<Requisition>('/requisitions', { method: 'POST', body: JSON.stringify(body) }),
  approve: (id: string) =>
    request<Requisition>(`/requisitions/${id}/approve`, { method: 'POST' }),
  reject: (id: string) =>
    request<Requisition>(`/requisitions/${id}/reject`, { method: 'POST' }),
  issue: (id: string) =>
    request<Requisition>(`/requisitions/${id}/issue`, { method: 'POST' }),
};
