import { supabase } from '@/lib/supabase';
import type { InvoiceStatus } from '@/types/database';

export interface SupplierInvoice {
  id: string;
  documentNumber: string | null;
  supplierId: string;
  supplierName: string;
  orderId: string | null;
  invoiceNumber: string;
  status: InvoiceStatus;
  currency: string;
  issueDate: string;
  dueDate: string | null;
  total: number;
  paidAmount: number;
  balance: number;
  createdAt: string;
}

interface Row {
  id: string;
  document_number: string | null;
  supplier_id: string;
  order_id: string | null;
  invoice_number: string;
  status: InvoiceStatus;
  currency: string;
  issue_date: string;
  due_date: string | null;
  total: number;
  paid_amount: number;
  balance: number;
  created_at: string;
  suppliers: { legal_name: string } | null;
}

const LIST_SELECT =
  'id, document_number, supplier_id, order_id, invoice_number, status, currency, issue_date, due_date, total, paid_amount, balance, created_at, suppliers(legal_name)';

function toDomain(r: Row): SupplierInvoice {
  return {
    id: r.id,
    documentNumber: r.document_number,
    supplierId: r.supplier_id,
    supplierName: r.suppliers?.legal_name ?? '',
    orderId: r.order_id,
    invoiceNumber: r.invoice_number,
    status: r.status,
    currency: r.currency,
    issueDate: r.issue_date,
    dueDate: r.due_date,
    total: r.total,
    paidAmount: r.paid_amount,
    balance: r.balance,
    createdAt: r.created_at,
  };
}

export const supplierInvoicesService = {
  async list(filters: { status?: string; supplierId?: string }) {
    let query = supabase.from('supplier_invoices').select(LIST_SELECT);
    if (filters.status) query = query.eq('status', filters.status);
    if (filters.supplierId) query = query.eq('supplier_id', filters.supplierId);
    const { data, error } = await query
      .order('issue_date', { ascending: false })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map(toDomain);
  },

  /** Facturas con saldo pendiente de un suplidor (para aplicar pagos). */
  async pendingBySupplier(supplierId: string): Promise<SupplierInvoice[]> {
    const { data, error } = await supabase
      .from('supplier_invoices')
      .select(LIST_SELECT)
      .eq('supplier_id', supplierId)
      .in('status', ['pending', 'partially_paid'])
      .order('issue_date', { ascending: true })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map(toDomain);
  },

  async create(
    input: {
      supplierId: string;
      orderId: string | null;
      invoiceNumber: string;
      currency: string;
      issueDate: string;
      dueDate: string | null;
      subtotal: number;
      taxTotal: number;
      total: number;
      notes: string;
    },
    companyId: string,
  ): Promise<string> {
    const { data: docNumber, error: seqErr } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'FAC', p_prefix: 'FAC' },
    );
    if (seqErr) throw seqErr;

    const { data, error } = await supabase
      .from('supplier_invoices')
      .insert({
        company_id: companyId,
        document_number: docNumber,
        supplier_id: input.supplierId,
        order_id: input.orderId,
        invoice_number: input.invoiceNumber,
        currency: input.currency,
        issue_date: input.issueDate,
        due_date: input.dueDate,
        subtotal: input.subtotal,
        tax_total: input.taxTotal,
        total: input.total,
        notes: input.notes || null,
        status: 'pending',
      })
      .select('id')
      .single();
    if (error) throw error;
    return data.id;
  },
};
