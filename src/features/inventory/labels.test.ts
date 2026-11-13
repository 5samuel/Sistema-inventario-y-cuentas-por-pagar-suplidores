import { describe, it, expect } from 'vitest';
import {
  statusVariant,
  MOVEMENT_TYPE_LABEL,
  TRANSFER_STATUS_LABEL,
  ADJUSTMENT_TYPE_LABEL,
} from './labels';

describe('statusVariant', () => {
  it('marca estados finales positivos como success', () => {
    expect(statusVariant('applied')).toBe('success');
    expect(statusVariant('received')).toBe('success');
    expect(statusVariant('finished')).toBe('success');
    expect(statusVariant('approved')).toBe('success');
  });

  it('marca cancelados y rechazados como destructive', () => {
    expect(statusVariant('cancelled')).toBe('destructive');
    expect(statusVariant('rejected')).toBe('destructive');
  });

  it('marca estados intermedios como warning', () => {
    expect(statusVariant('in_transit')).toBe('warning');
    expect(statusVariant('partially_received')).toBe('warning');
    expect(statusVariant('in_progress')).toBe('warning');
  });

  it('marca borradores como neutral', () => {
    expect(statusVariant('draft')).toBe('neutral');
  });
});

describe('labels de dominio', () => {
  it('cubre todos los tipos de movimiento', () => {
    expect(MOVEMENT_TYPE_LABEL.transfer_in).toBe('Transferencia (entrada)');
    expect(MOVEMENT_TYPE_LABEL.receipt).toBe('Recepción');
  });

  it('traduce estados de transferencia y tipos de ajuste', () => {
    expect(TRANSFER_STATUS_LABEL.in_transit).toBe('En tránsito');
    expect(ADJUSTMENT_TYPE_LABEL.loss).toBe('Pérdida');
  });
});
