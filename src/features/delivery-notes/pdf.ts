import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

/** Datos de cabecera del conduce necesarios para el PDF (subconjunto). */
export interface ConduceNote {
  documentNumber: string | null;
  dispatchNumber: string | null;
  customerName: string;
  carrier: string | null;
  vehiclePlate: string | null;
  driverName: string | null;
  dispatchedAt: string;
}

export interface ConduceLine {
  productCode: string;
  productName: string;
  quantity: number;
}

export interface ConduceData {
  note: ConduceNote;
  companyName: string;
  customerAddress: string | null;
  lines: ConduceLine[];
}

/**
 * Genera el PDF de un conduce (nota de entrega) con encabezado de empresa,
 * datos del cliente y transporte, tabla de productos y un código QR que
 * codifica el número de conduce para verificación. Devuelve el PDF como Blob.
 *
 * Se ejecuta íntegramente en el navegador (jsPDF + qrcode); no requiere
 * backend. El QR permite validar el documento escaneándolo.
 */
export async function generateConducePdf(data: ConduceData): Promise<Blob> {
  const { note, companyName, customerAddress, lines } = data;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = margin;

  // ─── Encabezado: empresa + título ───
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(companyName, margin, y);
  doc.setFontSize(14);
  doc.setTextColor(80, 80, 80);
  doc.text('CONDUCE / NOTA DE ENTREGA', pageW - margin, y, { align: 'right' });
  doc.setTextColor(0, 0, 0);
  y += 8;

  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  // ─── QR con el número de conduce (para verificación al escanear) ───
  const qrPayload = JSON.stringify({
    tipo: 'conduce',
    numero: note.documentNumber,
    pedido: note.dispatchNumber,
    fecha: note.dispatchedAt,
  });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, { width: 120, margin: 0 });
  doc.addImage(qrDataUrl, 'PNG', pageW - margin - 30, y, 30, 30);

  // ─── Datos del documento ───
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('No. Conduce:', margin, y + 2);
  doc.setFont('helvetica', 'normal');
  doc.text(note.documentNumber ?? '—', margin + 30, y + 2);

  doc.setFont('helvetica', 'bold');
  doc.text('Pedido:', margin, y + 8);
  doc.setFont('helvetica', 'normal');
  doc.text(note.dispatchNumber ?? '—', margin + 30, y + 8);

  doc.setFont('helvetica', 'bold');
  doc.text('Fecha:', margin, y + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(
    format(new Date(note.dispatchedAt), "dd 'de' MMMM 'de' yyyy, HH:mm", { locale: es }),
    margin + 30,
    y + 14,
  );
  y += 26;

  // ─── Cliente y transporte ───
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Cliente', margin, y);
  doc.text('Transporte', pageW / 2 + 5, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(note.customerName || '—', margin, y);
  if (customerAddress) {
    doc.text(doc.splitTextToSize(customerAddress, 80), margin, y + 5);
  }
  doc.text(`Transportista: ${note.carrier ?? '—'}`, pageW / 2 + 5, y);
  doc.text(`Vehículo: ${note.vehiclePlate ?? '—'}`, pageW / 2 + 5, y + 5);
  doc.text(`Conductor: ${note.driverName ?? '—'}`, pageW / 2 + 5, y + 10);
  y += 20;

  // ─── Tabla de productos ───
  doc.setFillColor(240, 240, 240);
  doc.rect(margin, y, pageW - 2 * margin, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Código', margin + 2, y + 5.5);
  doc.text('Producto', margin + 30, y + 5.5);
  doc.text('Cantidad', pageW - margin - 2, y + 5.5, { align: 'right' });
  y += 8;

  doc.setFont('helvetica', 'normal');
  for (const line of lines) {
    if (y > 260) {
      doc.addPage();
      y = margin;
    }
    doc.text(line.productCode, margin + 2, y + 5);
    doc.text(doc.splitTextToSize(line.productName, 110), margin + 30, y + 5);
    doc.text(line.quantity.toFixed(2), pageW - margin - 2, y + 5, { align: 'right' });
    y += 7;
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, y, pageW - margin, y);
  }
  y += 20;

  // ─── Firmas ───
  if (y > 250) { doc.addPage(); y = margin + 20; }
  const colW = (pageW - 2 * margin) / 2;
  doc.setDrawColor(120, 120, 120);
  doc.line(margin + 10, y, margin + colW - 10, y);
  doc.line(margin + colW + 10, y, pageW - margin - 10, y);
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text('Entregado por', margin + colW / 2, y + 5, { align: 'center' });
  doc.text('Recibido por', margin + colW + colW / 2, y + 5, { align: 'center' });

  return doc.output('blob');
}

/** Descarga el PDF del conduce en el navegador. */
export async function downloadConducePdf(data: ConduceData): Promise<void> {
  const blob = await generateConducePdf(data);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `conduce-${data.note.documentNumber ?? 'sin-numero'}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
