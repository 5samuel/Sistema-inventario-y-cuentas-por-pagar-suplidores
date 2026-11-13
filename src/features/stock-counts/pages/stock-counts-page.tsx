import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, ScanLine, Play, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { FormField } from '@/components/forms/form-field';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { usePermissions } from '@/features/auth/permissions';
import { useWarehouses } from '@/features/warehouses/hooks';
import {
  useStockCounts,
  useCountLines,
  useCreateStockCount,
  useStartCount,
  useSaveCounted,
  useFinishCount,
} from '../hooks';
import { COUNT_STATUS_LABEL, statusVariant } from '@/features/inventory/labels';
import type { StockCount } from '../service';
import { cn } from '@/lib/utils';

export function StockCountsPage() {
  const { can } = usePermissions();
  const canManage = can('stock_counts.manage');
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<StockCount | null>(null);
  const [warehouseId, setWarehouseId] = useState('');

  const { data: counts, isLoading } = useStockCounts();
  const { data: warehouses } = useWarehouses();
  const createCount = useCreateStockCount();

  return (
    <>
      <PageHeader
        title="Conteo físico"
        description="Verificación de existencias reales contra el sistema."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Almacén' },
          { label: 'Conteo Físico' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              Nuevo conteo
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !counts || counts.length === 0 ? (
          <EmptyState icon={ScanLine} title="Sin conteos" description="Aún no hay conteos físicos." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Almacén</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {counts.map((c) => (
                  <tr key={c.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{c.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.warehouseName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(c.createdAt), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(c.status)}>{COUNT_STATUS_LABEL[c.status]}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setDetail(c)}>
                        Abrir
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="Nuevo conteo físico" size="sm">
        <div className="space-y-4">
          <FormField label="Almacén" htmlFor="wh" required hint="Se incluirán todos los productos con existencia en el almacén.">
            <Select
              id="wh"
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              placeholder="Selecciona…"
              options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))}
            />
          </FormField>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() =>
                createCount.mutate(warehouseId, {
                  onSuccess: () => {
                    setCreateOpen(false);
                    setWarehouseId('');
                  },
                })
              }
              disabled={!warehouseId}
              loading={createCount.isPending}
            >
              Crear conteo
            </Button>
          </div>
        </div>
      </Dialog>

      {detail && (
        <CountDetailDialog count={detail} canManage={canManage} onClose={() => setDetail(null)} />
      )}
    </>
  );
}

function CountDetailDialog({
  count,
  canManage,
  onClose,
}: {
  count: StockCount;
  canManage: boolean;
  onClose: () => void;
}) {
  const { data: lines, isLoading } = useCountLines(count.id);
  const startCount = useStartCount();
  const saveCounted = useSaveCounted();
  const finishCount = useFinishCount();
  const [confirmFinish, setConfirmFinish] = useState(false);

  const inProgress = count.status === 'in_progress' || count.status === 'pending_review';

  return (
    <>
      <Dialog
        open
        onClose={onClose}
        title={`Conteo ${count.documentNumber ?? ''}`}
        description={count.warehouseName}
        size="xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <Badge variant={statusVariant(count.status)}>{COUNT_STATUS_LABEL[count.status]}</Badge>
          {canManage && count.status === 'scheduled' && (
            <Button
              size="sm"
              onClick={() => startCount.mutate(count.id)}
              loading={startCount.isPending}
            >
              <Play className="size-4" />
              Iniciar conteo
            </Button>
          )}
          {canManage && inProgress && (
            <Button size="sm" onClick={() => setConfirmFinish(true)}>
              <CheckCircle2 className="size-4" />
              Finalizar
            </Button>
          )}
        </div>

        {isLoading ? (
          <Skeleton className="h-40" />
        ) : !lines || lines.length === 0 ? (
          <EmptyState icon={ScanLine} title="Sin productos" description="El conteo no tiene líneas." />
        ) : (
          <div className="max-h-[55vh] overflow-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Producto</th>
                  <th className="px-3 py-2 text-right font-medium">Teórico</th>
                  <th className="px-3 py-2 text-right font-medium">Contado</th>
                  <th className="px-3 py-2 text-right font-medium">Diferencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lines.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2">
                      <p>{l.productName}</p>
                      <p className="font-mono text-xs text-muted-foreground">{l.productCode}</p>
                    </td>
                    <td className="px-3 py-2 text-right font-mono">{l.theoreticalQty.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right">
                      {inProgress ? (
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          defaultValue={l.countedQty ?? ''}
                          onBlur={(e) => {
                            const v = e.target.value;
                            if (v !== '')
                              saveCounted.mutate({ lineId: l.id, qty: Number(v) });
                          }}
                          className="ml-auto w-28 text-right"
                        />
                      ) : (
                        <span className="font-mono">
                          {l.countedQty !== null ? l.countedQty.toFixed(2) : '—'}
                        </span>
                      )}
                    </td>
                    <td
                      className={cn(
                        'px-3 py-2 text-right font-mono',
                        l.countedQty !== null && l.difference !== 0
                          ? l.difference > 0
                            ? 'text-success'
                            : 'text-destructive'
                          : 'text-muted-foreground',
                      )}
                    >
                      {l.countedQty !== null ? l.difference.toFixed(2) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={confirmFinish}
        onClose={() => setConfirmFinish(false)}
        onConfirm={() =>
          finishCount.mutate(count.id, {
            onSuccess: () => {
              setConfirmFinish(false);
              onClose();
            },
          })
        }
        title="Finalizar conteo"
        message="Al finalizar, las diferencias generarán un ajuste automático que modificará el inventario. ¿Continuar?"
        confirmLabel="Finalizar y ajustar"
        loading={finishCount.isPending}
      />
    </>
  );
}
