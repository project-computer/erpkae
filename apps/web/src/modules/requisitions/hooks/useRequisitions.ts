import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectKeys } from '@/modules/budget';
import { inventoryKeys } from '@/modules/inventory';
import { requisitionsApi } from '../api/requisitionsApi';
import type { RequisitionListParams } from '../types';

export const requisitionKeys = {
  all: ['requisitions'] as const,
  list: (params: RequisitionListParams) => [...requisitionKeys.all, 'list', params] as const,
  detail: (id: string) => [...requisitionKeys.all, 'detail', id] as const,
};

/**
 * One page of a project's requisitions, filtered and searched on the server. While another tab,
 * search or page size loads, the rows already on screen stay in place instead of flashing a skeleton.
 */
export function useRequisitions(params: RequisitionListParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: requisitionKeys.list(params),
    queryFn: () => requisitionsApi.list(params),
    placeholderData: keepPreviousData,
    enabled: options.enabled,
  });
}

/** One requisition by id, for a link that points at a row which is not on the loaded page. */
export function useRequisition(id: string | null) {
  return useQuery({
    queryKey: requisitionKeys.detail(id ?? ''),
    queryFn: () => requisitionsApi.get(id ?? ''),
    enabled: id !== null,
  });
}

export function useCreateRequisition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requisitionsApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: requisitionKeys.all }),
  });
}

export function useApproveRequisition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requisitionsApi.approve,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: requisitionKeys.all }),
  });
}

export function useRejectRequisition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requisitionsApi.reject,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: requisitionKeys.all }),
  });
}

/** Issuing stock changes requisitions, inventory quantities and project actual cost together. */
export function useIssueRequisition() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requisitionsApi.issue,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: requisitionKeys.all }),
        queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: projectKeys.all }),
      ]),
  });
}
