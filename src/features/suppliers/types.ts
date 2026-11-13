import type { SupplierStatus, SupplierIdType } from '@/types/database';

export type { SupplierStatus, SupplierIdType };

export interface Supplier {
  id: string;
  idType: SupplierIdType;
  taxId: string | null;
  legalName: string;
  commercialName: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  mainContact: string | null;
  paymentTerms: string | null;
  creditDays: number;
  currency: string;
  bankAccount: string | null;
  status: SupplierStatus;
  notes: string | null;
  createdAt: string;
}
