import { supabase } from '@/lib/supabase';
import type { PaymentMethod, PaymentStatus } from '@/types/database';

export interface SupplierPayment {
  id: string;
  documentNumber: string | null;
  supplierId: string;
  supplierName: string;
  status: PaymentStatus;
  method: PaymentMethod;
  reference: string | null;
  currency: string;
  amount: number;
  appliedAmount: number;
  paymentDate: string;
  createdAt: string;
}

interface Row {
  id: string;
  document_number: string | null;
  supplier_id: string;
  status: PaymentStatus;
  method: PaymentMethod;
  reference: string | null;
  currency: string;
  amount: number;
  applied_amount: number;
  payment_date: string;
  created_at: string;
  suppliers: { legal_name: string } | null;
}

const LIST_SELECT =
  'id, document_number, supplier_id, status, method, reference, currency, amount, applied_amount, payment_date, created_at, suppliers(legal_name)';

export interface PaymentApplication {
  invoiceId: string;
  amount: number;
}

export const supplierPaymentsService = {
  async list(status?: string): Promise<SupplierPayment[]> {
    let query = supabase.from('supplier_payments').select(LIST_SELECT);
    if (status) query = query.eq('status', status);
    const { data, error } = await query
      .order('payment_date', { ascending: false })
      .returns<Row[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({
      id: r.id,
      documentNumber: r.document_number,
      supplierId: r.supplier_id,
      supplierName: r.suppliers?.legal_name ?? '',
      status: r.status,
      method: r.method,
      reference: r.reference,
      currency: r.currency,
      amount: r.amount,
      appliedAmount: r.applied_amount,
      paymentDate: r.payment_date,
      createdAt: r.created_at,
    }));
  },

  /** Registra un pago y lo aplica a facturas en un solo flujo transaccional. */
  async createAndApply(
    input: {
      supplierId: string;
      method: PaymentMethod;
      reference: string;
      currency: string;
      amount: number;
      paymentDate: string;
      notes: string;
      applications: PaymentApplication[];
    },
    companyId: string,
  ): Promise<void> {
    const { data: docNumber, error: seqErr } = await supabase.rpc(
      'next_document_number',
      { p_company_id: companyId, p_doc_type: 'PAG', p_prefix: 'PAG' },
    );
    if (seqErr) throw seqErr;

    const { data: header, error: hErr } = await supabase
      .from('supplier_payments')
      .insert({
        company_id: companyId,
        document_number: docNumber,
        supplier_id: input.supplierId,
        method: input.method,
        reference: input.reference || null,
        currency: input.currency,
        amount: input.amount,
        payment_date: input.paymentDate,
        notes: input.notes || null,
        status: 'draft',
      })
      .select('id')
      .single();
    if (hErr) throw hErr;

    const applications = input.applications
      .filter((a) => a.amount > 0)
      .map((a) => ({ invoice_id: a.invoiceId, amount: a.amount }));
    if (applications.length === 0) {
      throw new Error('Aplica el pago a al menos una factura.');
    }

    const { error: pErr } = await supabase.rpc('apply_payment', {
      p_payment_id: header.id,
      p_applications: applications,
    });
    if (pErr) throw pErr;
  },
};
