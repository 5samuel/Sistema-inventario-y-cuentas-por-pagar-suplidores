import { supabase } from '@/lib/supabase';
import type { PurchaseRequestStatus, RequestPriority } from '@/types/database';

export interface PurchaseRequest {
  id: string;
  documentNumber: string | null;
  status: PurchaseRequestStatus;
  priority: RequestPriority;
  requiredDate: string | null;
  requestingArea: string | null;
  justification: string | null;
  createdAt: string;
}

export interface NewRequestLine {
  productId: string;
  quantity: number;
}

interface Row {
  id: string;
  document_number: string | null;
  status: PurchaseRequestStatus;
  priority: RequestPriority;
  required_date: string | null;
  requesting_area: string | null;
  justification: string | null;
  created_at: string;
}

export const purchaseRequestsService = {
  async list(status?: string): Promise<PurchaseRequest[]> {
    let query = supabase
      .from('purchase_requests')
      .select('id, document_number, status, priority, required_date, requesting_area, justification, created_at');
    if (status) query = query.eq('status', status);
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      documentNumber: r.document_number,
      status: r.status,
      priority: r.priority,
      requiredDate: r.required_date,
      requestingArea: r.requesting_area,
      justification: r.justification,
      createdAt: r.created_at,
    }));
  },

  async create(
    input: {
      priority: RequestPriority;
      requiredDate: string | null;
      requestingArea: string;
      justification: string;
      lines: NewRequestLine[];
    },
    companyId: string,
  ): Promise<string> {
    const { data: docNumber, error: seqErr } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'SOL', p_prefix: 'SOL' },
    );
    if (seqErr) throw seqErr;

    const { data: header, error: hErr } = await supabase
      .from('purchase_requests')
      .insert({
        company_id: companyId,
        document_number: docNumber,
        priority: input.priority,
        required_date: input.requiredDate,
        requesting_area: input.requestingArea || null,
        justification: input.justification || null,
        status: 'requested',
      })
      .select('id')
      .single();
    if (hErr) throw hErr;

    const { error: lErr } = await supabase.from('purchase_request_lines').insert(
      input.lines.map((l) => ({
        company_id: companyId,
        request_id: header.id,
        product_id: l.productId,
        quantity: l.quantity,
      })),
    );
    if (lErr) throw lErr;
    return header.id;
  },

  async setStatus(id: string, status: PurchaseRequestStatus): Promise<void> {
    const { error } = await supabase
      .from('purchase_requests')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
  },

  async convertToOrder(
    requestId: string,
    supplierId: string,
    warehouseId: string,
  ): Promise<string> {
    const { data, error } = await supabase.rpc('convert_request_to_order', {
      p_request_id: requestId,
      p_supplier_id: supplierId,
      p_warehouse_id: warehouseId,
    });
    if (error) throw error;
    return data as string;
  },
};
