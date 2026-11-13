import { describe, it, expect } from 'vitest';
import {
  invoiceStatusVariant,
  INVOICE_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
} from './labels';

describe('invoiceStatusVariant', () => {
  it('pagada/aplicado → success', () => {
    expect(invoiceStatusVariant('paid')).toBe('success');
    expect(invoiceStatusVariant('applied')).toBe('success');
  });
  it('anulada/cancelada → destructive', () => {
    expect(invoiceStatusVariant('void')).toBe('destructive');
    expect(invoiceStatusVariant('cancelled')).toBe('destructive');
  });
  it('pendiente/parcial → warning', () => {
    expect(invoiceStatusVariant('pending')).toBe('warning');
    expect(invoiceStatusVariant('partially_paid')).toBe('warning');
  });
});

describe('etiquetas de CxP', () => {
  it('traduce estados y métodos', () => {
    expect(INVOICE_STATUS_LABEL.partially_paid).toBe('Parcialmente pagada');
    expect(PAYMENT_METHOD_LABEL.transfer).toBe('Transferencia');
    expect(PAYMENT_METHOD_LABEL.check).toBe('Cheque');
  });
});
