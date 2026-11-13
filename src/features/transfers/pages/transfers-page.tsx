import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, Trash2, ArrowLeftRight, Truck, PackageCheck } from 'lucide-react';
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
import { usePermissions } from '@/features/auth/permissions';
import { useWarehouses } from '@/features/warehouses/hooks';
import { useProducts } from '@/features/products/hooks';
import {
  useTransfers,
  useTransferLines,
  useCreateTransfer,
  useShipTransfer,
  useReceiveTransfer,
} from '../hooks';
import { TRANSFER_STATUS_LABEL, statusVariant } from '@/features/inventory/labels';
import type { Transfer, NewTransferLine } from '../service';

export function TransfersPage() {
  const { can } = usePermissions();
  const canManage = can('transfers.manage');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Transfer | null>(null);

  const { data: transfers, isLoading } = useTransfers(statusFilter || undefined);

  return (
    <>
      <PageHeader
        title="Transferencias"
        description="Movimiento de mercancía entre almacenes."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Almacén' },
          { label: 'Transferencias' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              Nueva transferencia
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        <div className="border-b border-border p-4">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="Todos los estados"
            options={Object.entries(TRANSFER_STATUS_LABEL).map(([value, label]) => ({
              value,
              label,
            }))}
            className="sm:w-64"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !transfers || transfers.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="Sin transferencias"
            description="Aún no hay transferencias registradas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Origen → Destino</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {transfers.map((t) => (
                  <tr key={t.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{t.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3">
                      {t.sourceWarehouseName} <span className="text-muted-foreground">→</span>{' '}
                      {t.destWarehouseName}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(t.createdAt), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(t.status)}>
                        {TRANSFER_STATUS_LABEL[t.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setDetail(t)}>
                        Ver
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {createOpen && (
        <CreateTransferDialog onClose={() => setCreateOpen(false)} />
      )}
      {detail && (
        <TransferDetailDialog
          transfer={detail}
          canManage={canManage}
          onClose={() => setDetail(null)}
        />
      )}
    </>
  );
}

// ── Diálogo de creación ─────────────────────────────────────────────────────
function CreateTransferDialog({ onClose }: { onClose: () => void }) {
  const { data: warehouses } = useWarehouses();
  const { data: productsData } = useProducts({ page: 1, pageSize: 100 });
  const createTransfer = useCreateTransfer();

  const [source, setSource] = useState('');
  const [dest, setDest] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<NewTransferLine[]>([]);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');

  const addLine = () => {
    if (!productId || !qty || Number(qty) <= 0) return;
    if (lines.some((l) => l.productId === productId)) return;
    setLines([...lines, { productId, quantity: Number(qty) }]);
    setProductId('');
    setQty('');
  };

  const productName = (id: string) =>
    productsData?.items.find((p) => p.id === id)?.name ?? id;

  const canSubmit = source && dest && source !== dest && lines.length > 0;

  const submit = () => {
    createTransfer.mutate(
      { sourceWarehouseId: source, destWarehouseId: dest, notes, lines },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <Dialog open onClose={onClose} title="Nueva transferencia" size="lg">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Almacén origen" htmlFor="source" required>
            <Select
              id="source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Selecciona…"
              options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))}
            />
          </FormField>
          <FormField
            label="Almacén destino"
            htmlFor="dest"
            required
            error={source && dest && source === dest ? 'Debe ser distinto al origen.' : undefined}
          >
            <Select
              id="dest"
              value={dest}
              onChange={(e) => setDest(e.target.value)}
              placeholder="Selecciona…"
              options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))}
            />
          </FormField>
        </div>

        {/* Agregar líneas */}
        <div className="rounded-md border border-border p-3">
          <p className="mb-2 text-sm font-medium">Productos a transferir</p>
          <div className="flex gap-2">
            <Select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="Producto…"
              options={(productsData?.items ?? []).map((p) => ({ value: p.id, label: p.name }))}
              className="flex-1"
            />
            <Input
              type="number"
              min={0}
              step="0.01"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="Cant."
              className="w-28"
            />
            <Button type="button" variant="outline" onClick={addLine}>
              <Plus className="size-4" />
            </Button>
          </div>

          {lines.length > 0 && (
            <ul className="mt-3 space-y-1">
              {lines.map((l, i) => (
                <li
                  key={l.productId}
                  className="flex items-center justify-between rounded bg-muted/50 px-3 py-1.5 text-sm"
                >
                  <span>{productName(l.productId)}</span>
                  <span className="flex items-center gap-3">
                    <span className="font-mono">{l.quantity}</span>
                    <button
                      onClick={() => setLines(lines.filter((_, idx) => idx !== i))}
                      className="text-destructive"
                      aria-label="Quitar"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <FormField label="Observaciones" htmlFor="notes">
          <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={!canSubmit} loading={createTransfer.isPending}>
            Crear transferencia
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

// ── Diálogo de detalle con acciones de lifecycle ────────────────────────────
function TransferDetailDialog({
  transfer,
  canManage,
  onClose,
}: {
  transfer: Transfer;
  canManage: boolean;
  onClose: () => void;
}) {
  const { data: lines, isLoading } = useTransferLines(transfer.id);
  const ship = useShipTransfer();
  const receive = useReceiveTransfer();
  const [receiveQty, setReceiveQty] = useState<Record<string, string>>({});

  const canShip = transfer.status === 'approved' || transfer.status === 'preparing';
  const canReceive = transfer.status === 'in_transit' || transfer.status === 'partially_received';

  const doReceive = () => {
    const payload = (lines ?? [])
      .map((l) => ({ line_id: l.id, qty: Number(receiveQty[l.id] ?? 0) }))
      .filter((x) => x.qty > 0);
    if (payload.length === 0) return;
    receive.mutate({ id: transfer.id, lines: payload }, { onSuccess: () => onClose() });
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`Transferencia ${transfer.documentNumber ?? ''}`}
      description={`${transfer.sourceWarehouseName} → ${transfer.destWarehouseName}`}
      size="lg"
    >
      <div className="mb-4 flex items-center gap-2">
        <Badge variant={statusVariant(transfer.status)}>
          {TRANSFER_STATUS_LABEL[transfer.status]}
        </Badge>
      </div>

      {isLoading ? (
        <Skeleton className="h-32" />
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-medium">Producto</th>
                <th className="px-3 py-2 text-right font-medium">Cantidad</th>
                <th className="px-3 py-2 text-right font-medium">Recibido</th>
                {canReceive && <th className="px-3 py-2 text-right font-medium">Recibir ahora</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(lines ?? []).map((l) => {
                const pending = l.quantity - l.receivedQty;
                return (
                  <tr key={l.id}>
                    <td className="px-3 py-2">{l.productName}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.quantity.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.receivedQty.toFixed(2)}</td>
                    {canReceive && (
                      <td className="px-3 py-2 text-right">
                        <Input
                          type="number"
                          min={0}
                          max={pending}
                          step="0.01"
                          value={receiveQty[l.id] ?? ''}
                          onChange={(e) =>
                            setReceiveQty({ ...receiveQty, [l.id]: e.target.value })
                          }
                          placeholder={`máx ${pending}`}
                          className="ml-auto w-28 text-right"
                          disabled={pending <= 0}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {canManage && (canShip || canReceive) && (
        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
          {canShip && (
            <Button
              onClick={() => ship.mutate(transfer.id, { onSuccess: () => onClose() })}
              loading={ship.isPending}
            >
              <Truck />
              Enviar (descontar origen)
            </Button>
          )}
          {canReceive && (
            <Button onClick={doReceive} loading={receive.isPending}>
              <PackageCheck />
              Registrar recepción
            </Button>
          )}
        </div>
      )}
    </Dialog>
  );
}
