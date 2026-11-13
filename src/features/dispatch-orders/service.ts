import { supabase } from '@/lib/supabase';
import type { DispatchStatus } from '@/types/database';

export interface DispatchLine {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  dispatchedQty: number;
  returnedQty: number;
  unitPrice: number;
}

export interface DispatchOrder {
  id: string;
  documentNumber: string | null;
  warehouseId: string;
  warehouseName: string;
  customerName: string;
  customerDocument: string | null;
  customerAddress: string | null;
  status: DispatchStatus;
  notes: string | null;
  createdAt: string;
}

interface Row {
  id: string;
  document_number: string | null;
  warehouse_id: string;
  customer_name: string;
  customer_document: string | null;
  customer_address: string | null;
  status: DispatchStatus;
  notes: string | null;
  created_at: string;
  warehouses: { name: string } | null;
}

const LIST_SELECT =
  'id, document_number, warehouse_id, customer_name, customer_document, customer_address, status, notes, created_at, warehouses(name)';

function toDomain(r: Row): DispatchOrder {
  return {
    id: r.id,
    documentNumber: r.document_number,
    warehouseId: r.warehouse_id,
    warehouseName: r.warehouses?.name ?? '',
    customerName: r.customer_name,
    customerDocument: r.customer_document,
    customerAddress: r.customer_address,
    status: r.status,
    notes: r.notes,
    createdAt: r.created_at,
  };
}

export interface NewDispatchLine {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export const dispatchOrdersService = {
  async list(status?: string) {
    let query = supabase.from('dispatch_orders').select(LIST_SELECT);
    if (status) query = query.eq('status', status);
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map(toDomain);
  },

  async getLines(dispatchId: string): Promise<DispatchLine[]> {
    const { data, error } = await supabase
      .from('dispatch_order_lines')
      .select('id, product_id, quantity, dispatched_qty, returned_qty, unit_price, products(internal_code, name)')
      .eq('dispatch_id', dispatchId)
      .returns<
        Array<{
          id: string;
          product_id: string;
          quantity: number;
          dispatched_qty: number;
          returned_qty: number;
          unit_price: number;
          products: { internal_code: string; name: string } | null;
        }>
      >();
    if (error) throw error;
    return (data ?? []).map((l) => ({
      id: l.id,
      productId: l.product_id,
      productName: l.products?.name ?? '',
      productCode: l.products?.internal_code ?? '',
      quantity: l.quantity,
      dispatchedQty: l.dispatched_qty,
      returnedQty: l.returned_qty,
      unitPrice: l.unit_price,
    }));
  },

  async create(
    input: {
      warehouseId: string;
      customerName: string;
      customerDocument: string;
      customerAddress: string;
      notes: string;
      lines: NewDispatchLine[];
    },
    companyId: string,
  ): Promise<string> {
    const { data: docNumber, error: seqErr } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'PED', p_prefix: 'PED' },
    );
    if (seqErr) throw seqErr;

    const { data: header, error: hErr } = await supabase
      .from('dispatch_orders')
      .insert({
        company_id: companyId,
        document_number: docNumber,
        warehouse_id: input.warehouseId,
        customer_name: input.customerName,
        customer_document: input.customerDocument || null,
        customer_address: input.customerAddress || null,
        notes: input.notes || null,
        status: 'draft',
      })
      .select('id')
      .single();
    if (hErr) throw hErr;

    const { error: lErr } = await supabase.from('dispatch_order_lines').insert(
      input.lines.map((l) => ({
        company_id: companyId,
        dispatch_id: header.id,
        product_id: l.productId,
        quantity: l.quantity,
        unit_price: l.unitPrice,
      })),
    );
    if (lErr) throw lErr;
    return header.id;
  },

  async approve(id: string): Promise<void> {
    const { error } = await supabase.rpc('approve_dispatch_order', { p_dispatch_id: id });
    if (error) throw error;
  },

  async dispatch(
    id: string,
    transport: { carrier: string; vehicle: string; driver: string },
  ): Promise<void> {
    const { error } = await supabase.rpc('confirm_dispatch', {
      p_dispatch_id: id,
      p_carrier: transport.carrier || undefined,
      p_vehicle: transport.vehicle || undefined,
      p_driver: transport.driver || undefined,
    });
    if (error) throw error;
  },

  async markDelivered(id: string): Promise<void> {
    const { error } = await supabase.rpc('mark_delivered', { p_dispatch_id: id });
    if (error) throw error;
  },
};
