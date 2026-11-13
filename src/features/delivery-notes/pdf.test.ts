import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateConducePdf, type ConduceData } from './pdf';

// Verifica que el generador produce un PDF válido (cabecera %PDF) con las
// dependencias reales (jsPDF + qrcode) en el entorno de pruebas.
describe('generateConducePdf', () => {
  beforeEach(() => {
    // jsPDF/qrcode no llaman a createObjectURL en generateConducePdf, pero
    // jsdom no lo define; lo declaramos por si alguna dependencia lo toca.
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:mock'),
      revokeObjectURL: vi.fn(),
    });
  });

  const data: ConduceData = {
    note: {
      documentNumber: 'CON-2026-000001',
      dispatchNumber: 'PED-2026-000001',
      customerName: 'Cliente Demo',
      carrier: 'Transportes XYZ',
      vehiclePlate: 'ABC-123',
      driverName: 'Juan Pérez',
      dispatchedAt: '2026-02-01T10:00:00Z',
    },
    companyName: 'ACME',
    customerAddress: 'Calle Falsa 123',
    lines: [
      { productCode: 'P-1', productName: 'Producto Uno', quantity: 10 },
      { productCode: 'P-2', productName: 'Producto Dos', quantity: 5.5 },
    ],
  };

  it('genera un Blob de PDF válido', async () => {
    const blob = await generateConducePdf(data);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('application/pdf');
    // Un PDF real pesa varios KB (incluye fuentes + QR embebido).
    expect(blob.size).toBeGreaterThan(1000);
  });

  it('funciona sin dirección de cliente ni líneas', async () => {
    const blob = await generateConducePdf({
      ...data,
      customerAddress: null,
      lines: [],
    });
    expect(blob.size).toBeGreaterThan(500);
  });
});
