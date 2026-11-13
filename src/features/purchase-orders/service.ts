import { supabase } from '@/lib/supabase';
import type { PurchaseOrderStatus } from '@/types/database';

export interface POLine {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
  lineTotal: number;
  receivedQty: number;
  pending: number;
}

export interface PurchaseOrder {
  id: string;
  documentNumber: string | null;
  supplierId: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  status: PurchaseOrderStatus;
  currency: string;
  expectedDate: string | null;
  notes: string | null;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  createdAt: string;
}

interface PORow {
  id: string;
  document_number: string | null;
  supplier_id: string;
  warehouse_id: string;
  status: PurchaseOrderStatus;
  currency: string;
  expected_date: string | null;
  notes: string | null;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  created_at: string;
  suppliers: { legal_name: string } | null;
  warehouses: { name: string } | null;
}

const LIST_SELECT =
  'id, document_number, supplier_id, warehouse_id, status, currency, expected_date, notes, subtotal, discount_total, tax_total, total, created_at, suppliers(legal_name), warehouses(name)';

function toDomain(row: PORow): PurchaseOrder {
  return {
    id: row.id,
    documentNumber: row.document_number,
    supplierId: row.supplier_id,
    supplierName: row.suppliers?.legal_name ?? '',
    warehouseId: row.warehouse_id,
    warehouseName: row.warehouses?.name ?? '',
    status: row.status,
    currency: row.currency,
    expectedDate: row.expected_date,
    notes: row.notes,
    subtotal: row.subtotal,
    discountTotal: row.discount_total,
    taxTotal: row.tax_total,
    total: row.total,
    createdAt: row.created_at,
  };
}

export interface NewPOLine {
  productId: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

export const purchaseOrdersService = {
  async list(status?: string) {
    let query = supabase.from('purchase_orders').select(LIST_SELECT);
    if (status) query = query.eq('status', status);
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .returns<PORow[]>();
    if (error) throw error;
    return (data ?? []).map(toDomain);
  },

  async getLines(orderId: string): Promise<POLine[]> {
    const { data, error } = await supabase
      .from('purchase_order_lines')
      .select('id, product_id, quantity, unit_price, discount, tax_rate, line_total, received_qty, products(internal_code, name)')
      .eq('order_id', orderId)
      .returns<
        Array<{
          id: string;
          product_id: string;
          quantity: number;
          unit_price: number;
          discount: number;
          tax_rate: number;
          line_total: number;
          received_qty: number;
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
      unitPrice: l.unit_price,
      discount: l.discount,
      taxRate: l.tax_rate,
      lineTotal: l.line_total,
      receivedQty: l.received_qty,
      pending: l.quantity - l.received_qty,
    }));
  },

  async create(
    input: {
      supplierId: string;
      warehouseId: string;
      currency: string;
      expectedDate: string | null;
      notes: string;
      lines: NewPOLine[];
    },
    companyId: string,
  ): Promise<string> {
    const { data: docNumber, error: seqErr } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'OC', p_prefix: 'OC' },
    );
    if (seqErr) throw seqErr;

    const { data: header, error: hErr } = await supabase
      .from('purchase_orders')
      .insert({
        company_id: companyId,
        document_number: docNumber,
        supplier_id: input.supplierId,
        warehouse_id: input.warehouseId,
        currency: input.currency,
        expected_date: input.expectedDate,
        notes: input.notes || null,
        status: 'draft',
      })
      .select('id')
      .single();
    if (hErr) throw hErr;

    const { error: lErr } = await supabase.from('purchase_order_lines').insert(
      input.lines.map((l) => ({
        company_id: companyId,
        order_id: header.id,
        product_id: l.productId,
        quantity: l.quantity,
        unit_price: l.unitPrice,
        tax_rate: l.taxRate,
      })),
    );
    if (lErr) throw lErr;

    // Recalcula totales desde las líneas.
    const { error: rErr } = await supabase.rpc('recalc_purchase_order_totals', {
      p_order_id: header.id,
    });
    if (rErr) throw rErr;
    return header.id;
  },

  async approve(orderId: string): Promise<void> {
    const { error } = await supabase.rpc('approve_purchase_order', {
      p_order_id: orderId,
    });
    if (error) throw error;
  },
};
