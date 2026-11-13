import type {
  PurchaseRequestStatus,
  PurchaseOrderStatus,
  RequestPriority,
  GoodsReceiptStatus,
} from '@/types/database';

export const PR_STATUS_LABEL: Record<PurchaseRequestStatus, string> = {
  draft: 'Borrador',
  requested: 'Solicitada',
  in_review: 'En revisión',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  converted: 'Convertida en orden',
  cancelled: 'Cancelada',
};

export const PO_STATUS_LABEL: Record<PurchaseOrderStatus, string> = {
  draft: 'Borrador',
  pending_approval: 'Pendiente de aprobación',
  approved: 'Aprobada',
  rejected: 'Rechazada',
  partially_received: 'Parcialmente recibida',
  received: 'Recibida',
  closed: 'Cerrada',
  cancelled: 'Cancelada',
};

export const PRIORITY_LABEL: Record<RequestPriority, string> = {
  low: 'Baja',
  normal: 'Normal',
  high: 'Alta',
  urgent: 'Urgente',
};

export const GR_STATUS_LABEL: Record<GoodsReceiptStatus, string> = {
  draft: 'Borrador',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
};

export function poStatusVariant(
  s: string,
): 'success' | 'warning' | 'destructive' | 'default' | 'neutral' {
  if (['approved', 'received', 'closed', 'converted', 'confirmed'].includes(s)) return 'success';
  if (['rejected', 'cancelled'].includes(s)) return 'destructive';
  if (['draft'].includes(s)) return 'neutral';
  if (['pending_approval', 'partially_received', 'in_review', 'requested'].includes(s))
    return 'warning';
  return 'default';
}
