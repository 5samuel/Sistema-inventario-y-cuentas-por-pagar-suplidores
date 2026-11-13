import { supabase } from '@/lib/supabase';
import type { AdjustmentType, AdjustmentStatus } from '@/types/database';

export interface Adjustment {
  id: string;
  documentNumber: string | null;
  warehouseId: string;
  warehouseName: string;
  adjustmentType: AdjustmentType;
  status: AdjustmentStatus;
  reason: string;
  createdAt: string;
}

export interface NewAdjustmentLine {
  productId: string;
  quantity: number;
  unitCost: number;
}

interface Row {
  id: string;
  document_number: string | null;
  warehouse_id: string;
  adjustment_type: AdjustmentType;
  status: AdjustmentStatus;
  reason: string;
  created_at: string;
  warehouses: { name: string } | null;
}

export const adjustmentsService = {
  async list(status?: string): Promise<Adjustment[]> {
    let query = supabase
      .from('inventory_adjustments')
      .select('id, document_number, warehouse_id, adjustment_type, status, reason, created_at, warehouses(name)');
    if (status) query = query.eq('status', status);
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      documentNumber: r.document_number,
      warehouseId: r.warehouse_id,
      warehouseName: r.warehouses?.name ?? '',
      adjustmentType: r.adjustment_type,
      status: r.status,
      reason: r.reason,
      createdAt: r.created_at,
    }));
  },

  async create(
    input: {
      warehouseId: string;
      adjustmentType: AdjustmentType;
      reason: string;
      lines: NewAdjustmentLine[];
    },
    companyId: string,
  ): Promise<string> {
    const { data: docNumber, error: seqError } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'ADJ', p_prefix: 'ADJ' },
    );
    if (seqError) throw seqError;

    const { data: header, error: hErr } = await supabase
      .from('inventory_adjustments')
      .insert({
        company_id: companyId,
        warehouse_id: input.warehouseId,
        document_number: docNumber,
        adjustment_type: input.adjustmentType,
        status: 'approved', // simplificado: se aprueba al crear (aprobación fina en Fase 8)
        reason: input.reason,
      })
      .select('id')
      .single();
    if (hErr) throw hErr;

    const { error: lErr } = await supabase.from('inventory_adjustment_lines').insert(
      input.lines.map((l) => ({
        company_id: companyId,
        adjustment_id: header.id,
        product_id: l.productId,
        quantity: l.quantity,
        unit_cost: l.unitCost,
      })),
    );
    if (lErr) throw lErr;
    return header.id;
  },

  async apply(id: string): Promise<void> {
    const { error } = await supabase.rpc('apply_adjustment', { p_adjustment_id: id });
    if (error) throw error;
  },
};
