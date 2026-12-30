import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '../api/inventoryApi';

export const inventoryKeys = {
  all: ['inventory'] as const,
};

export function useInventory() {
  return useQuery({ queryKey: inventoryKeys.all, queryFn: inventoryApi.list });
}

export function useAddInventory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: inventoryApi.add,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
  });
}

export function useReceiveInventory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, qty }: { id: string; qty: number }) => inventoryApi.receive(id, qty),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['requisitions'] }),
      ]),
  });
}

export function useSetInventoryPrice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, unitPriceSatang }: { id: string; unitPriceSatang: number }) =>
      inventoryApi.setPrice(id, unitPriceSatang),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryKeys.all }),
        // Requisition rows embed itemStock/itemUnitPriceSatang, so refresh them together.
        queryClient.invalidateQueries({ queryKey: ['requisitions'] }),
      ]),
  });
}
