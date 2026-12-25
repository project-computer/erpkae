export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  stock: number;
  /** Only returned to roles allowed to see cost; null when not set yet. */
  unitPrice: number | null;
  /** False until office sets a price; unpriced items cannot be requisitioned. */
  priced: boolean;
}

export interface AddInventoryInput {
  name: string;
  unit: string;
  stock: number;
  unitPrice?: number;
}
