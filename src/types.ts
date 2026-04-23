export type Category = 'Todos' | 'Alimentos' | 'Limpeza' | 'Higiene' | 'Remédios' | 'Outros';
export type Unit = 'un' | 'kg' | 'g' | 'L' | 'ml' | 'pct' | 'cx';

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  minQty: number;
  currentQty: number;
  unit: Unit;
  imageUrl?: string;
  inCart?: boolean;
  price?: number;
  lastPurchasedQty?: number;
  shoppingQty?: number;
  owner?: string;
}

export interface Prescription {
  times: string[]; // ex: ["08:00", "20:00"]
  dosage: number;
}

export interface MedicationLog {
  id: string;
  itemId: string;
  date: string; // YYYY-MM-DD
  scheduledTime: string; // HH:MM
  takenAt: string; // ISO string
}
