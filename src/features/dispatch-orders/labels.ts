import type { DispatchStatus, ReturnStatus } from '@/types/database';

export const DISPATCH_STATUS_LABEL: Record<DispatchStatus, string> = {
  draft: 'Borrador',
  pending_approval: 'Pendiente de aprobación',
  approved: 'Aprobado (stock reservado)',
  preparing: 'Preparando',
  dispatched: 'Despachado',
  delivered: 'Entregado',
  partially_returned: 'Parcialmente devuelto',
  returned: 'Devuelto',
  rejected: 'Rechazado',
  cancelled: 'Cancelado',
};

export const RETURN_STATUS_LABEL: Record<ReturnStatus, string> = {
  draft: 'Borrador',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
};

export function dispatchStatusVariant(
  s: string,
): 'success' | 'warning' | 'destructive' | 'default' | 'neutral' {
  if (['delivered', 'dispatched', 'confirmed'].includes(s)) return 'success';
  if (['rejected', 'cancelled', 'returned'].includes(s)) return 'destructive';
  if (['draft'].includes(s)) return 'neutral';
  if (['approved', 'preparing', 'pending_approval', 'partially_returned'].includes(s))
    return 'warning';
  return 'default';
}
