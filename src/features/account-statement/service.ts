import { supabase } from '@/lib/supabase';
import type { InvoiceStatus } from '@/types/database';

export interface StatementLine {
  invoiceId: string;
  documentNumber: string | null;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string | null;
  total: number;
  paidAmount: number;
  balance: number;
  status: InvoiceStatus;
}

export const statementService = {
  async forSupplier(supplierId: string): Promise<StatementLine[]> {
    const { data, error } = await supabase.rpc('supplier_statement', {
      p_supplier_id: supplierId,
    });
    if (error) throw error;
    type StatementRow = {
      invoice_id: string;
      document_number: string | null;
      invoice_number: string;
      issue_date: string;
      due_date: string | null;
      total: number;
      paid_amount: number;
      balance: number;
      status: StatementLine['status'];
    };
    return ((data ?? []) as StatementRow[]).map((r) => ({
      invoiceId: r.invoice_id,
      documentNumber: r.document_number,
      invoiceNumber: r.invoice_number,
      issueDate: r.issue_date,
      dueDate: r.due_date,
      total: r.total,
      paidAmount: r.paid_amount,
      balance: r.balance,
      status: r.status,
    }));
  },
};
