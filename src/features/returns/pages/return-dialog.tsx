import { useState } from 'react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { FormField } from '@/components/forms/form-field';
import { useCreateReturn } from '../hooks';
import type { DispatchLine } from '@/features/dispatch-orders/service';
import type { NewReturnLine } from '../service';

interface ReturnDialogProps {
  dispatchId: string;
  warehouseId: string;
  lines: DispatchLine[];
  onClose: () => void;
  onDone: () => void;
}

export function ReturnDialog({ dispatchId, warehouseId, lines, onClose, onDone }: ReturnDialogProps) {
  const createReturn = useCreateReturn();
  const [reason, setReason] = useState('');
  // Solo líneas con cantidad despachada pendiente de devolver.
  const returnable = lines.filter((l) => l.dispatchedQty - l.returnedQty > 0);
  const [rows, setRows] = useState<Record<string, { qty: string; restock: boolean }>>(
    Object.fromEntries(returnable.map((l) => [l.id, { qty: '', restock: true }])),
  );

  const submit = () => {
    const returnLines: NewReturnLine[] = returnable
      .map((l) => ({
        dispatchLineId: l.id,
        productId: l.productId,
        quantity: Number(rows[l.id]?.qty) || 0,
        restock: rows[l.id]?.restock ?? true,
        unitCost: l.unitPrice,
      }))
      .filter((l) => l.quantity > 0);
    if (returnLines.length === 0 || !reason.trim()) return;
    createReturn.mutate(
      { dispatchId, warehouseId, reason, lines: returnLines },
      { onSuccess: onDone },
    );
  };

  return (
    <Dialog open onClose={onClose} title="Registrar devolución" description="Los productos marcados para reingreso vuelven al inventario." size="xl">
      <div className="space-y-4">
        <FormField label="Motivo de la devolución" htmlFor="reason" required>
          <Textarea id="reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        </FormField>

        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Producto</th>
                <th className="px-3 py-2 text-right font-medium">Disponible p/ devolver</th>
                <th className="px-3 py-2 text-right font-medium">Devolver</th>
                <th className="px-3 py-2 text-center font-medium">Reingresar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {returnable.map((l) => {
                const avail = l.dispatchedQty - l.returnedQty;
                return (
                  <tr key={l.id}>
                    <td className="px-3 py-2">{l.productName}</td>
                    <td className="px-3 py-2 text-right font-mono">{avail.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right">
                      <Input
                        type="number"
                        min={0}
                        max={avail}
                        step="0.01"
                        value={rows[l.id]?.qty ?? ''}
                        onChange={(e) => setRows({ ...rows, [l.id]: { ...rows[l.id], qty: e.target.value } })}
                        className="ml-auto w-24 text-right"
                      />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <Switch
                        checked={rows[l.id]?.restock ?? true}
                        onCheckedChange={(v) => setRows({ ...rows, [l.id]: { ...rows[l.id], restock: v } })}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} loading={createReturn.isPending}>
            Procesar devolución
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
