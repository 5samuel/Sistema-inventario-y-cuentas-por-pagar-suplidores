import type { InvoiceStatus, PaymentMethod, PaymentStatus } from '@/types/database';

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  draft: 'Borrador',
  pending: 'Pendiente',
  partially_paid: 'Parcialmente pagada',
  paid: 'Pagada',
  cancelled: 'Cancelada',
  void: 'Anulada',
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cash: 'Efectivo',
  transfer: 'Transferencia',
  check: 'Cheque',
  card: 'Tarjeta',
  credit_note: 'Nota de crédito',
  other: 'Otro',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  draft: 'Borrador',
  applied: 'Aplicado',
  cancelled: 'Cancelado',
};

export function invoiceStatusVariant(
  s: string,
): 'success' | 'warning' | 'destructive' | 'default' | 'neutral' {
  if (['paid', 'applied'].includes(s)) return 'success';
  if (['cancelled', 'void'].includes(s)) return 'destructive';
  if (['draft'].includes(s)) return 'neutral';
  if (['partially_paid', 'pending'].includes(s)) return 'warning';
  return 'default';
}
