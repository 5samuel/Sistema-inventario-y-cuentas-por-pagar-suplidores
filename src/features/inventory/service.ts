import { supabase } from '@/lib/supabase';
import type { MovementDirection, MovementType } from '@/types/database';

export interface InventoryBalance {
  productId: string;
  productCode: string;
  productName: string;
  warehouseId: string;
  warehouseName: string;
  quantity: number;
  reserved: number;
  available: number;
  averageCost: number;
  minStock: number;
  status: 'ok' | 'low' | 'out';
}

export interface KardexEntry {
  id: string;
  createdAt: string;
  direction: MovementDirection;
  movementType: MovementType;
  quantity: number;
  balanceBefore: number;
  balanceAfter: number;
  unitCost: number;
  documentNumber: string | null;
  sourceDocument: string | null;
  notes: string | null;
}

interface BalanceRow {
  product_id: string;
  warehouse_id: string;
  quantity: number;
  reserved: number;
  average_cost: number;
  products: { internal_code: string; name: string; min_stock: number } | null;
  warehouses: { name: string } | null;
}

export interface InventoryFilters {
  search?: string;
  warehouseId?: string;
  lowStock?: boolean;
  page: number;
  pageSize: number;
}

function balanceStatus(qty: number, min: number): InventoryBalance['status'] {
  if (qty <= 0) return 'out';
  if (min > 0 && qty <= min) return 'low';
  return 'ok';
}

export const inventoryService = {
  async listBalances(filters: InventoryFilters) {
    let query = supabase
      .from('inventory_balances')
      .select(
        'product_id, warehouse_id, quantity, reserved, average_cost, products!inner(internal_code, name, min_stock), warehouses!inner(name)',
        { count: 'exact' },
      );

    if (filters.warehouseId) query = query.eq('warehouse_id', filters.warehouseId);

    const from = (filters.page - 1) * filters.pageSize;
    const { data, error, count } = await query
      .order('quantity', { ascending: true })
      .range(from, from + filters.pageSize - 1)
      .returns<BalanceRow[]>();
    if (error) throw error;

    let items: InventoryBalance[] = (data ?? []).map((row) => {
      const qty = row.quantity;
      const min = row.products?.min_stock ?? 0;
      return {
        productId: row.product_id,
        productCode: row.products?.internal_code ?? '',
        productName: row.products?.name ?? '',
        warehouseId: row.warehouse_id,
        warehouseName: row.warehouses?.name ?? '',
        quantity: qty,
        reserved: row.reserved,
        available: qty - row.reserved,
        averageCost: row.average_cost,
        minStock: min,
        status: balanceStatus(qty, min),
      };
    });

    // Filtro de búsqueda y bajo mínimo en cliente sobre la página (el filtro
    // real por texto se aplicaría mejor con una vista; suficiente para Fase 3).
    if (filters.search) {
      const t = filters.search.toLowerCase();
      items = items.filter(
        (i) =>
          i.productName.toLowerCase().includes(t) ||
          i.productCode.toLowerCase().includes(t),
      );
    }
    if (filters.lowStock) items = items.filter((i) => i.status !== 'ok');

    return { items, total: count ?? 0 };
  },

  async getKardex(productId: string, warehouseId?: string): Promise<KardexEntry[]> {
    let query = supabase
      .from('inventory_movements')
      .select(
        'id, created_at, direction, movement_type, quantity, balance_before, balance_after, unit_cost, document_number, source_document, notes',
      )
      .eq('product_id', productId);
    if (warehouseId) query = query.eq('warehouse_id', warehouseId);

    const { data, error } = await query
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;

    return (data ?? []).map((m) => ({
      id: m.id,
      createdAt: m.created_at,
      direction: m.direction,
      movementType: m.movement_type,
      quantity: m.quantity,
      balanceBefore: m.balance_before,
      balanceAfter: m.balance_after,
      unitCost: m.unit_cost,
      documentNumber: m.document_number,
      sourceDocument: m.source_document,
      notes: m.notes,
    }));
  },
};
