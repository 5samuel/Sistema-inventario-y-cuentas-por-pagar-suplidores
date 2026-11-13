import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/forms/form-field';
import { useCreateReceipt } from '../hooks';
import type { PurchaseOrder, POLine } from '@/features/purchase-orders/service';
import type { NewReceiptLine } from '../service';

interface ReceiveDialogProps {
  order: PurchaseOrder;
  lines: POLine[];
  onClose: () => void;
  onDone: () => void;
}

/** Formulario de recepción: por cada línea con pendiente, capturar recibido/dañado. */
export function ReceiveDialog({ order, lines, onClose, onDone }: ReceiveDialogProps) {
  const createReceipt = useCreateReceipt();
  const [invoice, setInvoice] = useState('');
  const [rows, setRows] = useState<Record<string, { received: string; damaged: string }>>(
    Object.fromEntries(
      lines.filter((l) => l.pending > 0).map((l) => [l.id, { received: '', damaged: '' }]),
    ),
  );

  const pendingLines = lines.filter((l) => l.pending > 0);

  const submit = () => {
    const receiptLines: NewReceiptLine[] = pendingLines
      .map((l) => ({
        orderLineId: l.id,
        productId: l.productId,
        receivedQty: Number(rows[l.id]?.received) || 0,
        damagedQty: Number(rows[l.id]?.damaged) || 0,
        unitCost: l.unitPrice,
        lot: '',
        expiryDate: null,
      }))
      .filter((l) => l.receivedQty > 0 || l.damagedQty > 0);

    if (receiptLines.length === 0) return;

    createReceipt.mutate(
      {
        orderId: order.id,
        warehouseId: order.warehouseId,
        supplierInvoice: invoice,
        notes: '',
        lines: receiptLines,
      },
      { onSuccess: onDone },
    );
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Recepción — Orden ${order.documentNumber ?? ''}`}
      description="Registra las cantidades recibidas. Los dañados no entran al inventario."
      size="xl"
    >
      <div className="space-y-4">
        <FormField label="Factura del suplidor" htmlFor="invoice">
          <Input id="invoice" value={invoice} onChange={(e) => setInvoice(e.target.value)} placeholder="No. de factura (opcional)" />
        </FormField>

        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Producto</th>
                <th className="px-3 py-2 text-right font-medium">Pendiente</th>
                <th className="px-3 py-2 text-right font-medium">Recibido</th>
                <th className="px-3 py-2 text-right font-medium">Dañado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pendingLines.map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2">{l.productName}</td>
                  <td className="px-3 py-2 text-right font-mono">{l.pending.toFixed(2)}</td>
                  <td className="px-3 py-2 text-right">
                    <Input
                      type="number"
                      min={0}
                      max={l.pending}
                      step="0.01"
                      value={rows[l.id]?.received ?? ''}
                      onChange={(e) =>
                        setRows({ ...rows, [l.id]: { ...rows[l.id], received: e.target.value } })
                      }
                      className="ml-auto w-24 text-right"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={rows[l.id]?.damaged ?? ''}
                      onChange={(e) =>
                        setRows({ ...rows, [l.id]: { ...rows[l.id], damaged: e.target.value } })
                      }
                      className="ml-auto w-24 text-right"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} loading={createReceipt.isPending}>
            Confirmar recepción
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
