import { supabase } from '@/lib/supabase';
import type { GoodsReceiptStatus } from '@/types/database';

export interface GoodsReceipt {
  id: string;
  documentNumber: string | null;
  orderId: string;
  orderNumber: string | null;
  warehouseName: string;
  status: GoodsReceiptStatus;
  receiptDate: string;
  createdAt: string;
}

interface GRRow {
  id: string;
  document_number: string | null;
  order_id: string;
  status: GoodsReceiptStatus;
  receipt_date: string;
  created_at: string;
  purchase_orders: { document_number: string | null } | null;
  warehouses: { name: string } | null;
}

export interface NewReceiptLine {
  orderLineId: string;
  productId: string;
  receivedQty: number;
  damagedQty: number;
  unitCost: number;
  lot: string;
  expiryDate: string | null;
}

export const goodsReceiptsService = {
  async list(status?: string): Promise<GoodsReceipt[]> {
    let query = supabase
      .from('goods_receipts')
      .select('id, document_number, order_id, status, receipt_date, created_at, purchase_orders(document_number), warehouses(name)');
    if (status) query = query.eq('status', status);
    const { data, error } = await query
      .order('created_at', { ascending: false })
      .returns<GRRow[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      documentNumber: r.document_number,
      orderId: r.order_id,
      orderNumber: r.purchase_orders?.document_number ?? null,
      warehouseName: r.warehouses?.name ?? '',
      status: r.status,
      receiptDate: r.receipt_date,
      createdAt: r.created_at,
    }));
  },

  /** Crea una recepción en borrador con sus líneas y la confirma en un paso. */
  async createAndConfirm(
    input: {
      orderId: string;
      warehouseId: string;
      supplierInvoice: string;
      notes: string;
      lines: NewReceiptLine[];
    },
    companyId: string,
  ): Promise<void> {
    const { data: docNumber, error: seqErr } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'REC', p_prefix: 'REC' },
    );
    if (seqErr) throw seqErr;

    const { data: header, error: hErr } = await supabase
      .from('goods_receipts')
      .insert({
        company_id: companyId,
        document_number: docNumber,
        order_id: input.orderId,
        warehouse_id: input.warehouseId,
        supplier_invoice: input.supplierInvoice || null,
        notes: input.notes || null,
        status: 'draft',
      })
      .select('id')
      .single();
    if (hErr) throw hErr;

    const activeLines = input.lines.filter(
      (l) => l.receivedQty > 0 || l.damagedQty > 0,
    );
    if (activeLines.length === 0) {
      throw new Error('Debes registrar al menos una cantidad recibida o dañada.');
    }

    const { error: lErr } = await supabase.from('goods_receipt_lines').insert(
      activeLines.map((l) => ({
        company_id: companyId,
        receipt_id: header.id,
        order_line_id: l.orderLineId,
        product_id: l.productId,
        received_qty: l.receivedQty,
        damaged_qty: l.damagedQty,
        unit_cost: l.unitCost,
        lot: l.lot || null,
        expiry_date: l.expiryDate,
      })),
    );
    if (lErr) throw lErr;

    // Confirma: mueve inventario y actualiza la OC (transaccional en BD).
    const { error: cErr } = await supabase.rpc('confirm_receipt', {
      p_receipt_id: header.id,
    });
    if (cErr) throw cErr;
  },
};
