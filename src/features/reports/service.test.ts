import { describe, it, expect, vi, beforeEach } from 'vitest';
import { downloadCsv } from './service';

describe('downloadCsv', () => {
  let csvContent = '';

  beforeEach(() => {
    csvContent = '';
    // Interceptamos el constructor de Blob para capturar el texto crudo,
    // ya que jsdom no implementa Blob.text().
    vi.stubGlobal(
      'Blob',
      class {
        constructor(parts: string[]) {
          csvContent = parts.join('');
        }
      } as unknown as typeof globalThis.Blob,
    );
    global.URL.createObjectURL = vi.fn(() => 'blob:mock');
    global.URL.revokeObjectURL = vi.fn();
    vi.spyOn(document, 'createElement').mockReturnValue({
      href: '', download: '', click: vi.fn(),
    } as unknown as HTMLAnchorElement);
  });

  it('genera CSV con encabezados y filas', () => {
    downloadCsv('test.csv', ['A', 'B'], [[1, 2], [3, 4]]);
    expect(csvContent).toContain('A,B');
    expect(csvContent).toContain('1,2');
    expect(csvContent).toContain('3,4');
  });

  it('escapa valores con comas y comillas', () => {
    downloadCsv('t.csv', ['Nombre'], [['Pérez, Juan'], ['Dijo "hola"']]);
    expect(csvContent).toContain('"Pérez, Juan"');
    expect(csvContent).toContain('"Dijo ""hola"""');
  });

  it('incluye BOM para acentos en Excel', () => {
    downloadCsv('t.csv', ['X'], [['á']]);
    expect(csvContent.charCodeAt(0)).toBe(0xfeff);
  });
});
