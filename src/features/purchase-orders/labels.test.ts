import { describe, it, expect } from 'vitest';
import { poStatusVariant, PO_STATUS_LABEL, PR_STATUS_LABEL } from './labels';

describe('poStatusVariant', () => {
  it('estados exitosos → success', () => {
    expect(poStatusVariant('received')).toBe('success');
    expect(poStatusVariant('approved')).toBe('success');
    expect(poStatusVariant('converted')).toBe('success');
    expect(poStatusVariant('confirmed')).toBe('success');
  });
  it('rechazos/cancelaciones → destructive', () => {
    expect(poStatusVariant('rejected')).toBe('destructive');
    expect(poStatusVariant('cancelled')).toBe('destructive');
  });
  it('intermedios → warning', () => {
    expect(poStatusVariant('partially_received')).toBe('warning');
    expect(poStatusVariant('pending_approval')).toBe('warning');
  });
  it('borrador → neutral', () => {
    expect(poStatusVariant('draft')).toBe('neutral');
  });
});

describe('etiquetas de compras', () => {
  it('traduce estados de orden y solicitud', () => {
    expect(PO_STATUS_LABEL.partially_received).toBe('Parcialmente recibida');
    expect(PR_STATUS_LABEL.converted).toBe('Convertida en orden');
  });
});
