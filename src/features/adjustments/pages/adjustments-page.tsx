import { useState } from 'react';
import { Plus, Trash2, ClipboardCheck, Play } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { FormField } from '@/components/forms/form-field';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { usePermissions } from '@/features/auth/permissions';
import { useWarehouses } from '@/features/warehouses/hooks';
import { useProducts } from '@/features/products/hooks';
import { useAdjustments, useCreateAdjustment, useApplyAdjustment } from '../hooks';
import {
  ADJUSTMENT_TYPE_LABEL,
  ADJUSTMENT_STATUS_LABEL,
  statusVariant,
} from '@/features/inventory/labels';
import type { NewAdjustmentLine, Adjustment } from '../service';
import type { AdjustmentType } from '@/types/database';

export function AdjustmentsPage() {
  const { can } = usePermissions();
  const canManage = can('adjustments.manage');
  const [createOpen, setCreateOpen] = useState(false);
  const [toApply, setToApply] = useState<Adjustment | null>(null);

  const { data: adjustments, isLoading } = useAdjustments();
  const applyAdjustment = useApplyAdjustment();

  return (
    <>
      <PageHeader
        title="Ajustes de inventario"
        description="Entradas, salidas y correcciones de existencias."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Almacén' },
          { label: 'Ajustes' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              Nuevo ajuste
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !adjustments || adjustments.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="Sin ajustes" description="Aún no hay ajustes registrados." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Tipo</th>
                  <th className="px-4 py-3 font-medium">Almacén</th>
                  <th className="px-4 py-3 font-medium">Motivo</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {adjustments.map((a) => (
                  <tr key={a.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{a.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3">{ADJUSTMENT_TYPE_LABEL[a.adjustmentType]}</td>
                    <td className="px-4 py-3 text-muted-foreground">{a.warehouseName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{a.reason}</td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(a.status)}>
                        {ADJUSTMENT_STATUS_LABEL[a.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canManage && a.status === 'approved' && (
                        <Button variant="ghost" size="sm" onClick={() => setToApply(a)}>
                          <Play className="size-4" />
                          Aplicar
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {createOpen && <CreateAdjustmentDialog onClose={() => setCreateOpen(false)} />}

      <ConfirmDialog
        open={!!toApply}
        onClose={() => setToApply(null)}
        onConfirm={() =>
          toApply && applyAdjustment.mutate(toApply.id, { onSuccess: () => setToApply(null) })
        }
        title="Aplicar ajuste"
        message={`El ajuste ${toApply?.documentNumber ?? ''} modificará el inventario de forma permanente y generará movimientos en el Kardex. ¿Continuar?`}
        confirmLabel="Aplicar"
        loading={applyAdjustment.isPending}
      />
    </>
  );
}

const ADJ_TYPES: { value: AdjustmentType; label: string }[] = (
  Object.entries(ADJUSTMENT_TYPE_LABEL) as [AdjustmentType, string][]
)
  .filter(([v]) => v !== 'count_difference')
  .map(([value, label]) => ({ value, label }));

function CreateAdjustmentDialog({ onClose }: { onClose: () => void }) {
  const { data: warehouses } = useWarehouses();
  const { data: productsData } = useProducts({ page: 1, pageSize: 100 });
  const createAdjustment = useCreateAdjustment();

  const [warehouseId, setWarehouseId] = useState('');
  const [type, setType] = useState<AdjustmentType>('entry');
  const [reason, setReason] = useState('');
  const [lines, setLines] = useState<NewAdjustmentLine[]>([]);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');

  const addLine = () => {
    if (!productId || !qty || Number(qty) <= 0) return;
    if (lines.some((l) => l.productId === productId)) return;
    setLines([...lines, { productId, quantity: Number(qty), unitCost: Number(cost) || 0 }]);
    setProductId('');
    setQty('');
    setCost('');
  };

  const productName = (id: string) =>
    productsData?.items.find((p) => p.id === id)?.name ?? id;
  const isEntry = type === 'entry';
  const canSubmit = warehouseId && reason.trim() && lines.length > 0;

  return (
    <Dialog open onClose={onClose} title="Nuevo ajuste" size="lg">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Almacén" htmlFor="wh" required>
            <Select
              id="wh"
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              placeholder="Selecciona…"
              options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))}
            />
          </FormField>
          <FormField label="Tipo de ajuste" htmlFor="type" required>
            <Select
              id="type"
              value={type}
              onChange={(e) => setType(e.target.value as AdjustmentType)}
              options={ADJ_TYPES}
            />
          </FormField>
        </div>

        <FormField label="Motivo" htmlFor="reason" required>
          <Textarea id="reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        </FormField>

        <div className="rounded-md border border-border p-3">
          <p className="mb-2 text-sm font-medium">
            Líneas ({isEntry ? 'entrada' : 'salida'})
          </p>
          <div className="flex gap-2">
            <Select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="Producto…"
              options={(productsData?.items ?? []).map((p) => ({ value: p.id, label: p.name }))}
              className="flex-1"
            />
            <Input type="number" min={0} step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Cant." className="w-24" />
            {isEntry && (
              <Input type="number" min={0} step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="Costo" className="w-24" />
            )}
            <Button type="button" variant="outline" onClick={addLine}>
              <Plus className="size-4" />
            </Button>
          </div>
          {lines.length > 0 && (
            <ul className="mt-3 space-y-1">
              {lines.map((l, i) => (
                <li key={l.productId} className="flex items-center justify-between rounded bg-muted/50 px-3 py-1.5 text-sm">
                  <span>{productName(l.productId)}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono">
                      {l.quantity}{isEntry && l.unitCost > 0 ? ` @ ${l.unitCost}` : ''}
                    </span>
                    <button onClick={() => setLines(lines.filter((_, idx) => idx !== i))} className="text-destructive" aria-label="Quitar">
                      <Trash2 className="size-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => createAdjustment.mutate({ warehouseId, adjustmentType: type, reason, lines }, { onSuccess: onClose })} disabled={!canSubmit} loading={createAdjustment.isPending}>
            Crear ajuste
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
