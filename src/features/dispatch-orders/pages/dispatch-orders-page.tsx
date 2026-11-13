import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, Trash2, Truck, CheckCircle2, PackageCheck, ClipboardList, Undo2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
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
  useDispatchOrders,
  useDispatchLines,
  useCreateDispatch,
  useApproveDispatch,
  useConfirmDispatch,
  useMarkDelivered,
} from '../hooks';
import { DISPATCH_STATUS_LABEL, dispatchStatusVariant } from '../labels';
import { ReturnDialog } from '@/features/returns/pages/return-dialog';
import type { DispatchOrder, NewDispatchLine } from '../service';

export function DispatchOrdersPage() {
  const { can } = usePermissions();
  const canManage = can('dispatch_orders.manage');
  const canReturn = can('dispatch_returns.manage');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<DispatchOrder | null>(null);

  const { data: orders, isLoading } = useDispatchOrders(statusFilter || undefined);

  return (
    <>
      <PageHeader
        title="Pedidos de despacho"
        description="Salidas de mercancía a clientes, con reserva de inventario."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Despacho' },
          { label: 'Pedidos de Despacho' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              Nuevo pedido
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
            options={Object.entries(DISPATCH_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
            className="sm:w-72"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !orders || orders.length === 0 ? (
          <EmptyState icon={ClipboardList} title="Sin pedidos" description="Aún no hay pedidos de despacho." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Cliente</th>
                  <th className="px-4 py-3 font-medium">Almacén</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{o.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3">{o.customerName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.warehouseName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(o.createdAt), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={dispatchStatusVariant(o.status)}>
                        {DISPATCH_STATUS_LABEL[o.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setDetail(o)}>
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

      {createOpen && <CreateDispatchDialog onClose={() => setCreateOpen(false)} />}
      {detail && (
        <DispatchDetailDialog
          order={detail}
          canManage={canManage}
          canReturn={canReturn}
          onClose={() => setDetail(null)}
        />
      )}
    </>
  );
}

function CreateDispatchDialog({ onClose }: { onClose: () => void }) {
  const { data: warehouses } = useWarehouses();
  const { data: productsData } = useProducts({ page: 1, pageSize: 100 });
  const createDispatch = useCreateDispatch();

  const [warehouseId, setWarehouseId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerDoc, setCustomerDoc] = useState('');
  const [customerAddr, setCustomerAddr] = useState('');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<NewDispatchLine[]>([]);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');

  const addLine = () => {
    if (!productId || !qty || Number(qty) <= 0) return;
    if (lines.some((l) => l.productId === productId)) return;
    setLines([...lines, { productId, quantity: Number(qty), unitPrice: Number(price) || 0 }]);
    setProductId(''); setQty(''); setPrice('');
  };
  const productName = (id: string) => productsData?.items.find((p) => p.id === id)?.name ?? id;
  const canSubmit = warehouseId && customerName.trim() && lines.length > 0;

  return (
    <Dialog open onClose={onClose} title="Nuevo pedido de despacho" size="xl">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Almacén origen" htmlFor="wh" required>
            <Select id="wh" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} placeholder="Selecciona…" options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))} />
          </FormField>
          <FormField label="Cliente" htmlFor="cust" required>
            <Input id="cust" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </FormField>
          <FormField label="Documento del cliente" htmlFor="doc">
            <Input id="doc" value={customerDoc} onChange={(e) => setCustomerDoc(e.target.value)} placeholder="RNC / cédula" />
          </FormField>
          <FormField label="Dirección de entrega" htmlFor="addr">
            <Input id="addr" value={customerAddr} onChange={(e) => setCustomerAddr(e.target.value)} />
          </FormField>
        </div>

        <div className="rounded-md border border-border p-3">
          <p className="mb-2 text-sm font-medium">Productos a despachar</p>
          <div className="flex flex-wrap gap-2">
            <Select value={productId} onChange={(e) => setProductId(e.target.value)} placeholder="Producto…" options={(productsData?.items ?? []).map((p) => ({ value: p.id, label: p.name }))} className="min-w-40 flex-1" />
            <Input type="number" min={0} step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Cant." className="w-24" />
            <Input type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Precio" className="w-24" />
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
                    <span className="font-mono text-xs">{l.quantity} × {l.unitPrice.toFixed(2)}</span>
                    <button onClick={() => setLines(lines.filter((_, idx) => idx !== i))} className="text-destructive" aria-label="Quitar">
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
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            onClick={() =>
              createDispatch.mutate(
                { warehouseId, customerName, customerDocument: customerDoc, customerAddress: customerAddr, notes, lines },
                { onSuccess: onClose },
              )
            }
            disabled={!canSubmit}
            loading={createDispatch.isPending}
          >
            Crear pedido
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function DispatchDetailDialog({
  order,
  canManage,
  canReturn,
  onClose,
}: {
  order: DispatchOrder;
  canManage: boolean;
  canReturn: boolean;
  onClose: () => void;
}) {
  const { data: lines, isLoading } = useDispatchLines(order.id);
  const approve = useApproveDispatch();
  const markDelivered = useMarkDelivered();
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);

  const canApprove = order.status === 'draft' || order.status === 'pending_approval';
  const canDispatch = order.status === 'approved' || order.status === 'preparing';
  const canDeliver = order.status === 'dispatched';
  const canDoReturn =
    canReturn && ['dispatched', 'delivered', 'partially_returned'].includes(order.status);

  return (
    <>
      <Dialog
        open={!dispatchOpen && !returnOpen}
        onClose={onClose}
        title={`Pedido ${order.documentNumber ?? ''}`}
        description={`${order.customerName} — ${order.warehouseName}`}
        size="xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <Badge variant={dispatchStatusVariant(order.status)}>
            {DISPATCH_STATUS_LABEL[order.status]}
          </Badge>
          {order.customerAddress && (
            <p className="text-sm text-muted-foreground">{order.customerAddress}</p>
          )}
        </div>

        {isLoading ? (
          <Skeleton className="h-40" />
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Producto</th>
                  <th className="px-3 py-2 text-right font-medium">Cant.</th>
                  <th className="px-3 py-2 text-right font-medium">Despachado</th>
                  <th className="px-3 py-2 text-right font-medium">Devuelto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(lines ?? []).map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2">{l.productName}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.quantity.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.dispatchedQty.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.returnedQty.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cerrar</Button>
          {canManage && canApprove && (
            <Button onClick={() => setConfirmApprove(true)}>
              <CheckCircle2 />
              Aprobar (reservar)
            </Button>
          )}
          {canManage && canDispatch && (
            <Button onClick={() => setDispatchOpen(true)}>
              <Truck />
              Despachar
            </Button>
          )}
          {canManage && canDeliver && (
            <Button onClick={() => markDelivered.mutate(order.id, { onSuccess: onClose })} loading={markDelivered.isPending}>
              <PackageCheck />
              Marcar entregado
            </Button>
          )}
          {canDoReturn && (
            <Button variant="outline" onClick={() => setReturnOpen(true)}>
              <Undo2 />
              Registrar devolución
            </Button>
          )}
        </div>
      </Dialog>

      {dispatchOpen && (
        <DispatchConfirmDialog
          order={order}
          onClose={() => setDispatchOpen(false)}
          onDone={() => { setDispatchOpen(false); onClose(); }}
        />
      )}
      {returnOpen && lines && (
        <ReturnDialog
          dispatchId={order.id}
          warehouseId={order.warehouseId}
          lines={lines}
          onClose={() => setReturnOpen(false)}
          onDone={() => { setReturnOpen(false); onClose(); }}
        />
      )}

      <ConfirmDialog
        open={confirmApprove}
        onClose={() => setConfirmApprove(false)}
        onConfirm={() => approve.mutate(order.id, { onSuccess: () => { setConfirmApprove(false); onClose(); } })}
        title="Aprobar pedido"
        message="Al aprobar se reservará el stock necesario. Si no hay disponible suficiente, la operación fallará."
        confirmLabel="Aprobar y reservar"
        loading={approve.isPending}
      />
    </>
  );
}

function DispatchConfirmDialog({
  order,
  onClose,
  onDone,
}: {
  order: DispatchOrder;
  onClose: () => void;
  onDone: () => void;
}) {
  const confirmDispatch = useConfirmDispatch();
  const [carrier, setCarrier] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [driver, setDriver] = useState('');

  return (
    <Dialog open onClose={onClose} title="Confirmar despacho" description={`Pedido ${order.documentNumber ?? ''}`} size="md">
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Se descontará el stock y se generará el conduce. Datos del transporte:
        </p>
        <FormField label="Transportista" htmlFor="carrier">
          <Input id="carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Placa del vehículo" htmlFor="vehicle">
            <Input id="vehicle" value={vehicle} onChange={(e) => setVehicle(e.target.value)} />
          </FormField>
          <FormField label="Conductor" htmlFor="driver">
            <Input id="driver" value={driver} onChange={(e) => setDriver(e.target.value)} />
          </FormField>
        </div>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            onClick={() =>
              confirmDispatch.mutate(
                { id: order.id, transport: { carrier, vehicle, driver } },
                { onSuccess: onDone },
              )
            }
            loading={confirmDispatch.isPending}
          >
            <Truck />
            Confirmar despacho
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
