import { request } from '@/shared/lib/apiClient';
import type { AddInventoryInput, InventoryItem } from '../types';

export const inventoryApi = {
  list: () => request<InventoryItem[]>('/inventory'),
  add: (body: AddInventoryInput) =>
    request<InventoryItem>('/inventory', { method: 'POST', body: JSON.stringify(body) }),
  receive: (id: string, qty: number) =>
    request<InventoryItem>(`/inventory/${id}/receive`, {
      method: 'POST',
      body: JSON.stringify({ qty }),
    }),
  setPrice: (id: string, unitPriceSatang: number) =>
    request<InventoryItem>(`/inventory/${id}/price`, {
      method: 'PATCH',
      body: JSON.stringify({ unitPriceSatang }),
    }),
};
