import type { OrderItem } from '../types';

export type GarmentLine = Pick<OrderItem, 'id' | 'garmentType' | 'quantity'> & Partial<Pick<OrderItem, 'measurements' | 'designSelections' | 'wearer' | 'specialInstructions' | 'pricePerUnit' | 'totalPrice'>>;

export interface OrderDraft {
  id: string;
  orderId?: string;
  updatedAt: string;
  values: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    customerWhatsApp: string;
    customerId: string;
    garmentType: string;
    activeLineId?: string;
    garmentSelections: GarmentLine[];
    isCustomerFabric: boolean;
    selectedFabricId: string;
    fabricName: string;
    fabricColor: string;
    fabricMeters: number;
    measurements: Record<string, string | number>;
    designSelections: Record<string, string>;
    specialInstructions: string;
    deliveryDate: string;
    orderDate: string;
    totalAmount: number;
    paidAmount: number;
    originalPaid?: number;
  };
}

const prefix = (owner: string) => 'rayan.order-draft.v1:' + encodeURIComponent(owner) + ':';

export function listOrderDrafts(owner: string): OrderDraft[] {
  try {
    const drafts: OrderDraft[] = [];
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix(owner))) continue;
      try {
        const draft = JSON.parse(localStorage.getItem(key) || 'null') as OrderDraft | null;
        if (draft?.id && draft.values && Array.isArray(draft.values.garmentSelections)) drafts.push(draft);
      } catch {
        // Skip damaged entries and keep the remaining bills accessible.
      }
    }
    return drafts.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export function storeOrderDraft(owner: string, draft: OrderDraft): boolean {
  try {
    localStorage.setItem(prefix(owner) + draft.id, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function removeOrderDraft(owner: string, id: string): boolean {
  try {
    localStorage.removeItem(prefix(owner) + id);
    return true;
  } catch {
    return false;
  }
}
