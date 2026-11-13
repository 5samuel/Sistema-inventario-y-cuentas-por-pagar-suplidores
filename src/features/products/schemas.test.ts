import { describe, it, expect } from 'vitest';
import { productSchema } from './schemas';

const base = {
  internalCode: 'P-001',
  name: 'Producto de prueba',
  productType: 'good' as const,
  tracksInventory: true,
  tracksLot: false,
  tracksExpiry: false,
  minStock: 0,
  maxStock: 0,
  reorderPoint: 0,
  lastCost: 0,
  referencePrice: 0,
  status: 'active' as const,
};

describe('productSchema', () => {
  it('acepta un producto mínimo válido', () => {
    const result = productSchema.safeParse(base);
    expect(result.success).toBe(true);
  });

  it('exige código interno y nombre', () => {
    const r = productSchema.safeParse({ ...base, internalCode: '', name: '' });
    expect(r.success).toBe(false);
  });

  it('rechaza stock máximo menor que el mínimo', () => {
    const r = productSchema.safeParse({ ...base, minStock: 10, maxStock: 5 });
    expect(r.success).toBe(false);
    if (!r.success) {
      expect(r.error.issues.some((i) => i.path.includes('maxStock'))).toBe(true);
    }
  });

  it('permite máximo 0 (sin tope) aunque el mínimo sea mayor', () => {
    const r = productSchema.safeParse({ ...base, minStock: 10, maxStock: 0 });
    expect(r.success).toBe(true);
  });

  it('convierte strings numéricos a número (coerción)', () => {
    const r = productSchema.safeParse({
      ...base,
      minStock: '5' as unknown as number,
      referencePrice: '99.99' as unknown as number,
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.minStock).toBe(5);
      expect(r.data.referencePrice).toBe(99.99);
    }
  });

  it('rechaza valores negativos', () => {
    const r = productSchema.safeParse({ ...base, lastCost: -1 });
    expect(r.success).toBe(false);
  });
});
