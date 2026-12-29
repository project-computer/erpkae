export interface InventoryItem {
  id: string;
  name: string;
  unit: string;
  stock: number;
  /** Price per unit in satang (1 baht = 100 satang); only returned to roles allowed to see cost, null when not set yet. */
  unitPriceSatang: number | null;
  /** False until office sets a price; unpriced items cannot be requisitioned. */
  priced: boolean;
}

export interface AddInventoryInput {
  name: string;
  unit: string;
  stock: number;
  /** In satang; omitted when warehouse adds a material that still needs a price. */
  unitPriceSatang?: number;
}
