import { describe, it, expect } from 'vitest';
import { TABLE_LABELS } from './service';

describe('TABLE_LABELS', () => {
  it('traduce las tablas auditadas a nombres legibles', () => {
    expect(TABLE_LABELS.products).toBe('Productos');
    expect(TABLE_LABELS.supplier_invoices).toBe('Facturas de suplidores');
    expect(TABLE_LABELS.dispatch_orders).toBe('Pedidos de despacho');
  });

  it('cubre las 13 tablas de negocio auditadas', () => {
    expect(Object.keys(TABLE_LABELS)).toHaveLength(13);
  });
});
