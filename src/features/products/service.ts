import { supabase } from '@/lib/supabase';
import type { Product } from './types';
import type { ProductInput } from './schemas';
import type { Database } from '@/types/database';

/** Fila con relaciones embebidas de categoría/marca/unidad. */
interface ProductRow {
  id: string;
  internal_code: string;
  barcode: string | null;
  name: string;
  description: string | null;
  category_id: string | null;
  brand_id: string | null;
  unit_id: string | null;
  product_type: Product['productType'];
  tracks_inventory: boolean;
  tracks_lot: boolean;
  tracks_expiry: boolean;
  min_stock: number;
  max_stock: number;
  reorder_point: number;
  last_cost: number;
  average_cost: number;
  reference_price: number;
  weight: number | null;
  volume: number | null;
  status: Product['status'];
  created_at: string;
  categories: { name: string } | null;
  brands: { name: string } | null;
  units_of_measure: { name: string; abbreviation: string } | null;
}

function toDomain(row: ProductRow): Product {
  return {
    id: row.id,
    internalCode: row.internal_code,
    barcode: row.barcode,
    name: row.name,
    description: row.description,
    categoryId: row.category_id,
    categoryName: row.categories?.name ?? null,
    brandId: row.brand_id,
    brandName: row.brands?.name ?? null,
    unitId: row.unit_id,
    unitName: row.units_of_measure
      ? `${row.units_of_measure.name} (${row.units_of_measure.abbreviation})`
      : null,
    productType: row.product_type,
    tracksInventory: row.tracks_inventory,
    tracksLot: row.tracks_lot,
    tracksExpiry: row.tracks_expiry,
    minStock: row.min_stock,
    maxStock: row.max_stock,
    reorderPoint: row.reorder_point,
    lastCost: row.last_cost,
    averageCost: row.average_cost,
    referencePrice: row.reference_price,
    weight: row.weight,
    volume: row.volume,
    status: row.status,
    createdAt: row.created_at,
  };
}

const SELECT =
  'id, internal_code, barcode, name, description, category_id, brand_id, unit_id, product_type, tracks_inventory, tracks_lot, tracks_expiry, min_stock, max_stock, reorder_point, last_cost, average_cost, reference_price, weight, volume, status, created_at, categories(name), brands(name), units_of_measure(name, abbreviation)';

function emptyToNull(v: string | undefined): string | null {
  return v && v.length > 0 ? v : null;
}
function numOrNull(v: number | string | undefined): number | null {
  if (v === '' || v === undefined) return null;
  return Number(v);
}

/** Payload común de escritura, mapeando el input del formulario a columnas. */
function toRow(input: ProductInput) {
  return {
    internal_code: input.internalCode.trim(),
    barcode: emptyToNull(input.barcode),
    name: input.name.trim(),
    description: emptyToNull(input.description),
    category_id: emptyToNull(input.categoryId),
    brand_id: emptyToNull(input.brandId),
    unit_id: emptyToNull(input.unitId),
    product_type: input.productType,
    tracks_inventory: input.tracksInventory,
    tracks_lot: input.tracksLot,
    tracks_expiry: input.tracksExpiry,
    min_stock: input.minStock,
    max_stock: input.maxStock,
    reorder_point: input.reorderPoint,
    last_cost: input.lastCost,
    reference_price: input.referencePrice,
    weight: numOrNull(input.weight),
    volume: numOrNull(input.volume),
    status: input.status,
  };
}

export interface ProductFilters {
  search?: string;
  status?: string;
  categoryId?: string;
  page: number;
  pageSize: number;
}

export const productsService = {
  async list(filters: ProductFilters) {
    let query = supabase
      .from('products')
      .select(SELECT, { count: 'exact' })
      .is('deleted_at', null);

    if (filters.status) query = query.eq('status', filters.status);
    if (filters.categoryId) query = query.eq('category_id', filters.categoryId);
    if (filters.search) {
      const term = `%${filters.search}%`;
      query = query.or(
        `name.ilike.${term},internal_code.ilike.${term},barcode.ilike.${term}`,
      );
    }

    const from = (filters.page - 1) * filters.pageSize;
    const { data, error, count } = await query
      .order('name', { ascending: true })
      .range(from, from + filters.pageSize - 1)
      .returns<ProductRow[]>();
    if (error) throw error;
    return { items: (data ?? []).map(toDomain), total: count ?? 0 };
  },

  async create(input: ProductInput, companyId: string): Promise<Product> {
    const payload: Database['public']['Tables']['products']['Insert'] = {
      company_id: companyId,
      ...toRow(input),
    };
    const { data, error } = await supabase
      .from('products')
      .insert(payload)
      .select(SELECT)
      .single<ProductRow>();
    if (error) throw error;
    return toDomain(data);
  },

  async update(id: string, input: ProductInput): Promise<Product> {
    const payload: Database['public']['Tables']['products']['Update'] =
      toRow(input);
    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', id)
      .select(SELECT)
      .single<ProductRow>();
    if (error) throw error;
    return toDomain(data);
  },

  /**
   * Los productos con movimientos no se eliminan físicamente. El borrado
   * lógico pasa por una función RPC SECURITY DEFINER para no chocar con la
   * política de lectura (que filtra deleted_at).
   */
  async softDelete(id: string): Promise<void> {
    const { error } = await supabase.rpc('soft_delete_record', {
      p_table: 'products',
      p_id: id,
      p_permission: 'products.manage',
    });
    if (error) throw error;
  },
};
