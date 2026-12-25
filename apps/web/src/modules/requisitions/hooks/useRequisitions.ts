import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { projectKeys } from '@/modules/budget';
import { inventoryKeys } from '@/modules/inventory';
import { requisitionsApi } from '../api/requisitionsApi';

export const requisitionKeys = {
  all: ['requisitions'] as const,
};

export function useRequisitions() {
  return useQuery({ queryKey: requisitionKeys.all, queryFn: requisitionsApi.list });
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
