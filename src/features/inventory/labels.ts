import type { MovementType, AdjustmentType, TransferStatus, CountStatus, AdjustmentStatus } from '@/types/database';

export const MOVEMENT_TYPE_LABEL: Record<MovementType, string> = {
  receipt: 'Recepción',
  adjustment_in: 'Ajuste (entrada)',
  adjustment_out: 'Ajuste (salida)',
  transfer_out: 'Transferencia (salida)',
  transfer_in: 'Transferencia (entrada)',
  count_adjustment: 'Ajuste por conteo',
  dispatch: 'Despacho',
  initial: 'Carga inicial',
};

export const ADJUSTMENT_TYPE_LABEL: Record<AdjustmentType, string> = {
  entry: 'Entrada manual',
  exit: 'Salida manual',
  correction: 'Corrección',
  loss: 'Pérdida',
  damage: 'Avería',
  expiry: 'Vencimiento',
  donation: 'Donación',
  internal_use: 'Consumo interno',
  count_difference: 'Diferencia de conteo',
};

export const ADJUSTMENT_STATUS_LABEL: Record<AdjustmentStatus, string> = {
  draft: 'Borrador',
  pending_approval: 'Pendiente de aprobación',
  approved: 'Aprobado',
  applied: 'Aplicado',
  rejected: 'Rechazado',
  cancelled: 'Cancelado',
};

export const TRANSFER_STATUS_LABEL: Record<TransferStatus, string> = {
  draft: 'Borrador',
  pending_approval: 'Pendiente de aprobación',
  approved: 'Aprobada',
  preparing: 'Preparando',
  in_transit: 'En tránsito',
  partially_received: 'Parcialmente recibida',
  received: 'Recibida',
  rejected: 'Rechazada',
  cancelled: 'Cancelada',
};

export const COUNT_STATUS_LABEL: Record<CountStatus, string> = {
  scheduled: 'Programado',
  in_progress: 'En proceso',
  pending_review: 'Pendiente de revisión',
  finished: 'Finalizado',
  cancelled: 'Cancelado',
};

/** Variante de badge para cada estado de documento. */
export function statusVariant(
  status: string,
): 'success' | 'warning' | 'destructive' | 'default' | 'neutral' {
  if (['applied', 'received', 'finished', 'approved'].includes(status)) return 'success';
  if (['rejected', 'cancelled'].includes(status)) return 'destructive';
  if (['draft'].includes(status)) return 'neutral';
  if (['in_transit', 'partially_received', 'in_progress', 'preparing', 'pending_approval', 'pending_review'].includes(status))
    return 'warning';
  return 'default';
}
