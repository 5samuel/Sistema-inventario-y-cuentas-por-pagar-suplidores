import type { GenericStatus } from '@/types/database';

export interface Category {
  id: string;
  code: string;
  name: string;
  description: string | null;
  status: GenericStatus;
}

export interface Brand {
  id: string;
  code: string;
  name: string;
  status: GenericStatus;
}

export interface UnitOfMeasure {
  id: string;
  code: string;
  name: string;
  abbreviation: string;
  status: GenericStatus;
}
