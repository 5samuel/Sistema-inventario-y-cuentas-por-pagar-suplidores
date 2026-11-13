import { describe, it, expect } from 'vitest';
import { dispatchStatusVariant, DISPATCH_STATUS_LABEL, RETURN_STATUS_LABEL } from './labels';

describe('dispatchStatusVariant', () => {
  it('despachado y entregado → success', () => {
    expect(dispatchStatusVariant('dispatched')).toBe('success');
    expect(dispatchStatusVariant('delivered')).toBe('success');
  });
  it('devuelto y cancelado → destructive', () => {
    expect(dispatchStatusVariant('returned')).toBe('destructive');
    expect(dispatchStatusVariant('cancelled')).toBe('destructive');
  });
  it('aprobado (reservado) y parcial → warning', () => {
    expect(dispatchStatusVariant('approved')).toBe('warning');
    expect(dispatchStatusVariant('partially_returned')).toBe('warning');
  });
  it('borrador → neutral', () => {
    expect(dispatchStatusVariant('draft')).toBe('neutral');
  });
});

describe('etiquetas de despacho', () => {
  it('describe la reserva en el estado aprobado', () => {
    expect(DISPATCH_STATUS_LABEL.approved).toContain('reservado');
  });
  it('traduce estados de devolución', () => {
    expect(RETURN_STATUS_LABEL.confirmed).toBe('Confirmada');
  });
});
