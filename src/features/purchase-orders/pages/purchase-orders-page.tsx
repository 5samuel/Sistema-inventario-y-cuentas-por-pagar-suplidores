import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, Trash2, ShoppingCart, CheckCircle2, PackageCheck } from 'lucide-react';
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
import { useSuppliers } from '@/features/suppliers/hooks';
import {
  usePurchaseOrders,
  usePOLines,
  useCreatePurchaseOrder,
  useApprovePurchaseOrder,
} from '../hooks';
import { PO_STATUS_LABEL, poStatusVariant } from '../labels';
import { ReceiveDialog } from '@/features/goods-receipts/pages/receive-dialog';
import type { PurchaseOrder, NewPOLine } from '../service';

export function PurchaseOrdersPage() {
  const { can } = usePermissions();
  const canManage = can('purchase_orders.manage');
  const canReceive = can('goods_receipts.manage');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<PurchaseOrder | null>(null);

  const { data: orders, isLoading } = usePurchaseOrders(statusFilter || undefined);

  return (
    <>
      <PageHeader
        title="Órdenes de compra"
        description="Compras a suplidores y su recepción."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Compras' },
          { label: 'Órdenes de Compra' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              Nueva orden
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
            options={Object.entries(PO_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
            className="sm:w-64"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !orders || orders.length === 0 ? (
          <EmptyState icon={ShoppingCart} title="Sin órdenes de compra" description="Aún no hay órdenes registradas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Suplidor</th>
                  <th className="px-4 py-3 font-medium">Almacén</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{o.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3">{o.supplierName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.warehouseName}</td>
                    <td className="px-4 py-3 text-right font-mono">
                      {o.currency} {o.total.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={poStatusVariant(o.status)}>{PO_STATUS_LABEL[o.status]}</Badge>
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

      {createOpen && <CreatePODialog onClose={() => setCreateOpen(false)} />}
      {detail && (
        <PODetailDialog
          order={detail}
          canManage={canManage}
          canReceive={canReceive}
          onClose={() => setDetail(null)}
        />
      )}
    </>
  );
}

function CreatePODialog({ onClose }: { onClose: () => void }) {
  const { data: suppliers } = useSuppliers({ page: 1, pageSize: 100 });
  const { data: warehouses } = useWarehouses();
  const { data: productsData } = useProducts({ page: 1, pageSize: 100 });
  const createPO = useCreatePurchaseOrder();

  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [currency, setCurrency] = useState('DOP');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<NewPOLine[]>([]);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [tax, setTax] = useState('18');

  const addLine = () => {
    if (!productId || !qty || Number(qty) <= 0) return;
    if (lines.some((l) => l.productId === productId)) return;
    setLines([
      ...lines,
      { productId, quantity: Number(qty), unitPrice: Number(price) || 0, taxRate: Number(tax) || 0 },
    ]);
    setProductId(''); setQty(''); setPrice(''); setTax('18');
  };

  const productName = (id: string) => productsData?.items.find((p) => p.id === id)?.name ?? id;
  const estimatedTotal = lines.reduce(
    (sum, l) => sum + l.quantity * l.unitPrice * (1 + l.taxRate / 100),
    0,
  );
  const canSubmit = supplierId && warehouseId && lines.length > 0;

  return (
    <Dialog open onClose={onClose} title="Nueva orden de compra" size="xl">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Suplidor" htmlFor="sup" required>
            <Select
              id="sup"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              placeholder="Selecciona…"
              options={(suppliers?.items ?? []).map((s) => ({ value: s.id, label: s.legalName }))}
            />
          </FormField>
          <FormField label="Almacén destino" htmlFor="wh" required>
            <Select
              id="wh"
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              placeholder="Selecciona…"
              options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))}
            />
          </FormField>
          <FormField label="Moneda" htmlFor="cur">
            <Input id="cur" value={currency} onChange={(e) => setCurrency(e.target.value)} />
          </FormField>
        </div>

        <div className="rounded-md border border-border p-3">
          <p className="mb-2 text-sm font-medium">Líneas</p>
          <div className="flex flex-wrap gap-2">
            <Select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="Producto…"
              options={(productsData?.items ?? []).map((p) => ({ value: p.id, label: p.name }))}
              className="min-w-40 flex-1"
            />
            <Input type="number" min={0} step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Cant." className="w-20" />
            <Input type="number" min={0} step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Precio" className="w-24" />
            <Input type="number" min={0} step="0.01" value={tax} onChange={(e) => setTax(e.target.value)} placeholder="ITBIS%" className="w-20" />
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
                    <span className="font-mono text-xs">
                      {l.quantity} × {l.unitPrice.toFixed(2)} +{l.taxRate}%
                    </span>
                    <button onClick={() => setLines(lines.filter((_, idx) => idx !== i))} className="text-destructive" aria-label="Quitar">
                      <Trash2 className="size-4" />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {lines.length > 0 && (
            <p className="mt-2 text-right text-sm font-medium">
              Total estimado: {currency} {estimatedTotal.toFixed(2)}
            </p>
          )}
        </div>

        <FormField label="Observaciones" htmlFor="notes">
          <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            onClick={() =>
              createPO.mutate(
                { supplierId, warehouseId, currency, expectedDate: null, notes, lines },
                { onSuccess: onClose },
              )
            }
            disabled={!canSubmit}
            loading={createPO.isPending}
          >
            Crear orden
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function PODetailDialog({
  order,
  canManage,
  canReceive,
  onClose,
}: {
  order: PurchaseOrder;
  canManage: boolean;
  canReceive: boolean;
  onClose: () => void;
}) {
  const { data: lines, isLoading } = usePOLines(order.id);
  const approve = useApprovePurchaseOrder();
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);

  const canApprove = order.status === 'draft' || order.status === 'pending_approval';
  const canDoReceive = order.status === 'approved' || order.status === 'partially_received';

  return (
    <>
      <Dialog
        open={!receiveOpen}
        onClose={onClose}
        title={`Orden ${order.documentNumber ?? ''}`}
        description={`${order.supplierName} — ${order.warehouseName}`}
        size="xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <Badge variant={poStatusVariant(order.status)}>{PO_STATUS_LABEL[order.status]}</Badge>
          <p className="text-sm text-muted-foreground">
            Creada {format(new Date(order.createdAt), 'dd MMM yyyy', { locale: es })}
          </p>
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
                  <th className="px-3 py-2 text-right font-medium">Precio</th>
                  <th className="px-3 py-2 text-right font-medium">Recibido</th>
                  <th className="px-3 py-2 text-right font-medium">Pendiente</th>
                  <th className="px-3 py-2 text-right font-medium">Total línea</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(lines ?? []).map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2">{l.productName}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.quantity.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.unitPrice.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.receivedQty.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.pending.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right font-mono">{l.lineTotal.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border font-medium">
                  <td colSpan={5} className="px-3 py-2 text-right">Total</td>
                  <td className="px-3 py-2 text-right font-mono">
                    {order.currency} {order.total.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cerrar</Button>
          {canManage && canApprove && (
            <Button onClick={() => setConfirmApprove(true)}>
              <CheckCircle2 />
              Aprobar
            </Button>
          )}
          {canReceive && canDoReceive && (
            <Button onClick={() => setReceiveOpen(true)}>
              <PackageCheck />
              Registrar recepción
            </Button>
          )}
        </div>
      </Dialog>

      {receiveOpen && lines && (
        <ReceiveDialog
          order={order}
          lines={lines}
          onClose={() => setReceiveOpen(false)}
          onDone={() => {
            setReceiveOpen(false);
            onClose();
          }}
        />
      )}

      <ConfirmDialog
        open={confirmApprove}
        onClose={() => setConfirmApprove(false)}
        onConfirm={() =>
          approve.mutate(order.id, { onSuccess: () => { setConfirmApprove(false); onClose(); } })
        }
        title="Aprobar orden de compra"
        message={`¿Aprobar la orden ${order.documentNumber ?? ''}? Podrá recibirse mercancía contra ella.`}
        confirmLabel="Aprobar"
        loading={approve.isPending}
      />
    </>
  );
}
