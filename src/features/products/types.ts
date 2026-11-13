import type { ProductType, ProductStatus } from '@/types/database';

export type { ProductType, ProductStatus };

export interface Product {
  id: string;
  internalCode: string;
  barcode: string | null;
  name: string;
  description: string | null;
  categoryId: string | null;
  categoryName: string | null;
  brandId: string | null;
  brandName: string | null;
  unitId: string | null;
  unitName: string | null;
  productType: ProductType;
  tracksInventory: boolean;
  tracksLot: boolean;
  tracksExpiry: boolean;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  lastCost: number;
  averageCost: number;
  referencePrice: number;
  weight: number | null;
  volume: number | null;
  status: ProductStatus;
  createdAt: string;
}
