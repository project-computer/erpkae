import { request } from '@/shared/lib/apiClient';
import type { CreateRequisitionInput, Requisition, RequisitionListParams, RequisitionPage } from '../types';

/** Builds the query string from the parameters that are set; `all` is the server's default. */
const listQuery = (params: RequisitionListParams): string => {
  const query = new URLSearchParams();
  if (params.projectId) query.set('projectId', params.projectId);
  if (params.status && params.status !== 'all') query.set('status', params.status);
  const search = params.q?.trim();
  if (search) query.set('q', search);
  if (params.limit !== undefined) query.set('limit', String(params.limit));
  if (params.offset) query.set('offset', String(params.offset));
  const text = query.toString();
  return text ? `?${text}` : '';
};

export const requisitionsApi = {
  /** One page of the list. Filtering and search happen on the server, so history of any size stays fast. */
  list: (params: RequisitionListParams) => request<RequisitionPage>(`/requisitions${listQuery(params)}`),
  get: (id: string) => request<Requisition>(`/requisitions/${encodeURIComponent(id)}`),
  create: (body: CreateRequisitionInput) =>
    request<Requisition>('/requisitions', { method: 'POST', body: JSON.stringify(body) }),
  approve: (id: string) =>
    request<Requisition>(`/requisitions/${id}/approve`, { method: 'POST' }),
  reject: (id: string) =>
    request<Requisition>(`/requisitions/${id}/reject`, { method: 'POST' }),
  issue: (id: string) =>
    request<Requisition>(`/requisitions/${id}/issue`, { method: 'POST' }),
};
