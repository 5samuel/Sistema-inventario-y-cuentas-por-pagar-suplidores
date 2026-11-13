import { supabase } from '@/lib/supabase';

export interface ValuationRow {
  productId: string;
  productCode: string;
  productName: string;
  warehouseName: string;
  quantity: number;
  averageCost: number;
  totalValue: number;
}

export interface LowStockRow {
  productId: string;
  productCode: string;
  productName: string;
  warehouseName: string;
  quantity: number;
  minStock: number;
  reorderPoint: number;
  deficit: number;
}

export interface TopProductRow {
  productId: string;
  productCode: string;
  productName: string;
  outQuantity: number;
  movementCount: number;
}

export const reportsService = {
  async valuation(warehouseId?: string): Promise<ValuationRow[]> {
    const { data, error } = await supabase.rpc('report_inventory_valuation', {
      p_warehouse_id: warehouseId ?? undefined,
    });
    if (error) throw error;
    type Row = { product_id: string; product_code: string; product_name: string; warehouse_name: string; quantity: number; average_cost: number; total_value: number };
    return ((data ?? []) as Row[]).map((r) => ({
      productId: r.product_id,
      productCode: r.product_code,
      productName: r.product_name,
      warehouseName: r.warehouse_name,
      quantity: Number(r.quantity),
      averageCost: Number(r.average_cost),
      totalValue: Number(r.total_value),
    }));
  },

  async lowStock(): Promise<LowStockRow[]> {
    const { data, error } = await supabase.rpc('report_low_stock');
    if (error) throw error;
    type Row = { product_id: string; product_code: string; product_name: string; warehouse_name: string; quantity: number; min_stock: number; reorder_point: number; deficit: number };
    return ((data ?? []) as Row[]).map((r) => ({
      productId: r.product_id,
      productCode: r.product_code,
      productName: r.product_name,
      warehouseName: r.warehouse_name,
      quantity: Number(r.quantity),
      minStock: Number(r.min_stock),
      reorderPoint: Number(r.reorder_point),
      deficit: Number(r.deficit),
    }));
  },

  async topProducts(days: number): Promise<TopProductRow[]> {
    const { data, error } = await supabase.rpc('report_top_products', { p_days: days });
    if (error) throw error;
    type Row = { product_id: string; product_code: string; product_name: string; out_quantity: number; movement_count: number };
    return ((data ?? []) as Row[]).map((r) => ({
      productId: r.product_id,
      productCode: r.product_code,
      productName: r.product_name,
      outQuantity: Number(r.out_quantity),
      movementCount: Number(r.movement_count),
    }));
  },
};

/** Convierte filas a CSV y dispara la descarga en el navegador. */
export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (v: string | number) => {
    const s = String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers, ...rows].map((r) => r.map(escape).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
