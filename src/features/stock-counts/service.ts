import { supabase } from '@/lib/supabase';
import type { CountStatus } from '@/types/database';

export interface StockCount {
  id: string;
  documentNumber: string | null;
  warehouseId: string;
  warehouseName: string;
  status: CountStatus;
  createdAt: string;
}

export interface CountLine {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  theoreticalQty: number;
  countedQty: number | null;
  difference: number;
}

interface CountRow {
  id: string;
  document_number: string | null;
  warehouse_id: string;
  status: CountStatus;
  created_at: string;
  warehouses: { name: string } | null;
}

export const stockCountsService = {
  async list(): Promise<StockCount[]> {
    const { data, error } = await supabase
      .from('stock_counts')
      .select('id, document_number, warehouse_id, status, created_at, warehouses(name)')
      .order('created_at', { ascending: false })
      .returns<CountRow[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      documentNumber: r.document_number,
      warehouseId: r.warehouse_id,
      warehouseName: r.warehouses?.name ?? '',
      status: r.status,
      createdAt: r.created_at,
    }));
  },

  async getLines(countId: string): Promise<CountLine[]> {
    const { data, error } = await supabase
      .from('stock_count_lines')
      .select('id, product_id, theoretical_qty, counted_qty, difference, products(internal_code, name)')
      .eq('stock_count_id', countId)
      .returns<
        Array<{
          id: string;
          product_id: string;
          theoretical_qty: number;
          counted_qty: number | null;
          difference: number;
          products: { internal_code: string; name: string } | null;
        }>
      >();
    if (error) throw error;
    return (data ?? []).map((l) => ({
      id: l.id,
      productId: l.product_id,
      productName: l.products?.name ?? '',
      productCode: l.products?.internal_code ?? '',
      theoreticalQty: l.theoretical_qty,
      countedQty: l.counted_qty,
      difference: l.difference,
    }));
  },

  /** Crea un conteo para un almacén incluyendo todos sus productos con balance. */
  async create(warehouseId: string, companyId: string): Promise<string> {
    const { data: docNumber, error: seqError } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'CNT', p_prefix: 'CNT' },
    );
    if (seqError) throw seqError;

    const { data: header, error: hErr } = await supabase
      .from('stock_counts')
      .insert({
        company_id: companyId,
        warehouse_id: warehouseId,
        document_number: docNumber,
        status: 'scheduled',
      })
      .select('id')
      .single();
    if (hErr) throw hErr;

    // Líneas: todos los productos con balance en ese almacén.
    const { data: balances, error: bErr } = await supabase
      .from('inventory_balances')
      .select('product_id')
      .eq('warehouse_id', warehouseId);
    if (bErr) throw bErr;

    if (balances && balances.length > 0) {
      const { error: lErr } = await supabase.from('stock_count_lines').insert(
        balances.map((b) => ({
          company_id: companyId,
          stock_count_id: header.id,
          product_id: b.product_id,
        })),
      );
      if (lErr) throw lErr;
    }
    return header.id;
  },

  async start(countId: string): Promise<void> {
    const { error } = await supabase.rpc('start_stock_count', { p_count_id: countId });
    if (error) throw error;
  },

  async saveCounted(lineId: string, countedQty: number): Promise<void> {
    const { error } = await supabase
      .from('stock_count_lines')
      .update({ counted_qty: countedQty })
      .eq('id', lineId);
    if (error) throw error;
  },

  async finish(countId: string): Promise<void> {
    const { error } = await supabase.rpc('finish_stock_count', { p_count_id: countId });
    if (error) throw error;
  },
};
