import { supabase } from '@/lib/supabase';
import type { ReturnStatus } from '@/types/database';

export interface DispatchReturn {
  id: string;
  documentNumber: string | null;
  dispatchId: string;
  dispatchNumber: string | null;
  warehouseName: string;
  status: ReturnStatus;
  reason: string;
  returnDate: string;
  createdAt: string;
}

interface Row {
  id: string;
  document_number: string | null;
  dispatch_id: string;
  status: ReturnStatus;
  reason: string;
  return_date: string;
  created_at: string;
  dispatch_orders: { document_number: string | null } | null;
  warehouses: { name: string } | null;
}

export interface NewReturnLine {
  dispatchLineId: string;
  productId: string;
  quantity: number;
  restock: boolean;
  unitCost: number;
}

export const returnsService = {
  async list(): Promise<DispatchReturn[]> {
    const { data, error } = await supabase
      .from('dispatch_returns')
      .select('id, document_number, dispatch_id, status, reason, return_date, created_at, dispatch_orders(document_number), warehouses(name)')
      .order('created_at', { ascending: false })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      documentNumber: r.document_number,
      dispatchId: r.dispatch_id,
      dispatchNumber: r.dispatch_orders?.document_number ?? null,
      warehouseName: r.warehouses?.name ?? '',
      status: r.status,
      reason: r.reason,
      returnDate: r.return_date,
      createdAt: r.created_at,
    }));
  },

  /** Crea una devolución en borrador y la procesa (reingresa stock) en un paso. */
  async createAndProcess(
    input: {
      dispatchId: string;
      warehouseId: string;
      reason: string;
      lines: NewReturnLine[];
    },
    companyId: string,
  ): Promise<void> {
    const { data: docNumber, error: seqErr } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'DEV', p_prefix: 'DEV' },
    );
    if (seqErr) throw seqErr;

    const { data: header, error: hErr } = await supabase
      .from('dispatch_returns')
      .insert({
        company_id: companyId,
        document_number: docNumber,
        dispatch_id: input.dispatchId,
        warehouse_id: input.warehouseId,
        reason: input.reason,
        status: 'draft',
      })
      .select('id')
      .single();
    if (hErr) throw hErr;

    const active = input.lines.filter((l) => l.quantity > 0);
    if (active.length === 0) throw new Error('Registra al menos una cantidad a devolver.');

    const { error: lErr } = await supabase.from('dispatch_return_lines').insert(
      active.map((l) => ({
        company_id: companyId,
        return_id: header.id,
        dispatch_line_id: l.dispatchLineId,
        product_id: l.productId,
        quantity: l.quantity,
        restock: l.restock,
        unit_cost: l.unitCost,
      })),
    );
    if (lErr) throw lErr;

    const { error: pErr } = await supabase.rpc('process_return', {
      p_return_id: header.id,
    });
    if (pErr) throw pErr;
  },
};
