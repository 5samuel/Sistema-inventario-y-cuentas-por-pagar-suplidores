import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, Trash2, FileText, Check, X, ArrowRight } from 'lucide-react';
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
import { useProducts } from '@/features/products/hooks';
import { useSuppliers } from '@/features/suppliers/hooks';
import { useWarehouses } from '@/features/warehouses/hooks';
import {
  usePurchaseRequests,
  useCreateRequest,
  useSetRequestStatus,
  useConvertToOrder,
} from '../hooks';
import { PR_STATUS_LABEL, PRIORITY_LABEL, poStatusVariant } from '@/features/purchase-orders/labels';
import type { PurchaseRequest, NewRequestLine } from '../service';
import type { RequestPriority } from '@/types/database';

export function PurchaseRequestsPage() {
  const { can } = usePermissions();
  const canManage = can('purchase_requests.manage');
  const canConvert = can('purchase_orders.manage');
  const [createOpen, setCreateOpen] = useState(false);
  const [convert, setConvert] = useState<PurchaseRequest | null>(null);

  const { data: requests, isLoading } = usePurchaseRequests();
  const setStatus = useSetRequestStatus();

  return (
    <>
      <PageHeader
        title="Solicitudes de compra"
        description="Requerimientos de compra antes de generar una orden."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Compras' },
          { label: 'Solicitudes de Compra' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              Nueva solicitud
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
        ) : !requests || requests.length === 0 ? (
          <EmptyState icon={FileText} title="Sin solicitudes" description="Aún no hay solicitudes de compra." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Prioridad</th>
                  <th className="px-4 py-3 font-medium">Área</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{r.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3">{PRIORITY_LABEL[r.priority]}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.requestingArea ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(r.createdAt), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={poStatusVariant(r.status)}>{PR_STATUS_LABEL[r.status]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {canManage && (r.status === 'requested' || r.status === 'in_review') && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setStatus.mutate({ id: r.id, status: 'approved' })}
                            >
                              <Check className="size-4 text-success" />
                              Aprobar
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setStatus.mutate({ id: r.id, status: 'rejected' })}
                            >
                              <X className="size-4 text-destructive" />
                            </Button>
                          </>
                        )}
                        {canConvert && r.status === 'approved' && (
                          <Button variant="ghost" size="sm" onClick={() => setConvert(r)}>
                            <ArrowRight className="size-4" />
                            Convertir en OC
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {createOpen && <CreateRequestDialog onClose={() => setCreateOpen(false)} />}
      {convert && <ConvertDialog request={convert} onClose={() => setConvert(null)} />}
    </>
  );
}

const PRIORITIES: { value: RequestPriority; label: string }[] = (
  Object.entries(PRIORITY_LABEL) as [RequestPriority, string][]
).map(([value, label]) => ({ value, label }));

function CreateRequestDialog({ onClose }: { onClose: () => void }) {
  const { data: productsData } = useProducts({ page: 1, pageSize: 100 });
  const createRequest = useCreateRequest();
  const [priority, setPriority] = useState<RequestPriority>('normal');
  const [area, setArea] = useState('');
  const [justification, setJustification] = useState('');
  const [lines, setLines] = useState<NewRequestLine[]>([]);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('');

  const addLine = () => {
    if (!productId || !qty || Number(qty) <= 0) return;
    if (lines.some((l) => l.productId === productId)) return;
    setLines([...lines, { productId, quantity: Number(qty) }]);
    setProductId(''); setQty('');
  };
  const productName = (id: string) => productsData?.items.find((p) => p.id === id)?.name ?? id;

  return (
    <Dialog open onClose={onClose} title="Nueva solicitud de compra" size="lg">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Prioridad" htmlFor="prio">
            <Select id="prio" value={priority} onChange={(e) => setPriority(e.target.value as RequestPriority)} options={PRIORITIES} />
          </FormField>
          <FormField label="Área solicitante" htmlFor="area">
            <Input id="area" value={area} onChange={(e) => setArea(e.target.value)} />
          </FormField>
        </div>
        <FormField label="Justificación" htmlFor="just">
          <Textarea id="just" rows={2} value={justification} onChange={(e) => setJustification(e.target.value)} />
        </FormField>

        <div className="rounded-md border border-border p-3">
          <p className="mb-2 text-sm font-medium">Productos solicitados</p>
          <div className="flex gap-2">
            <Select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="Producto…"
              options={(productsData?.items ?? []).map((p) => ({ value: p.id, label: p.name }))}
              className="flex-1"
            />
            <Input type="number" min={0} step="0.01" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Cant." className="w-24" />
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
                    <span className="font-mono">{l.quantity}</span>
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
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            onClick={() =>
              createRequest.mutate(
                { priority, requiredDate: null, requestingArea: area, justification, lines },
                { onSuccess: onClose },
              )
            }
            disabled={lines.length === 0}
            loading={createRequest.isPending}
          >
            Crear solicitud
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function ConvertDialog({ request, onClose }: { request: PurchaseRequest; onClose: () => void }) {
  const { data: suppliers } = useSuppliers({ page: 1, pageSize: 100 });
  const { data: warehouses } = useWarehouses();
  const convert = useConvertToOrder();
  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');

  return (
    <Dialog open onClose={onClose} title="Convertir en orden de compra" description={request.documentNumber ?? ''} size="sm">
      <div className="space-y-4">
        <FormField label="Suplidor" htmlFor="sup" required>
          <Select id="sup" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} placeholder="Selecciona…" options={(suppliers?.items ?? []).map((s) => ({ value: s.id, label: s.legalName }))} />
        </FormField>
        <FormField label="Almacén destino" htmlFor="wh" required>
          <Select id="wh" value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} placeholder="Selecciona…" options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))} />
        </FormField>
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            onClick={() =>
              convert.mutate(
                { requestId: request.id, supplierId, warehouseId },
                { onSuccess: onClose },
              )
            }
            disabled={!supplierId || !warehouseId}
            loading={convert.isPending}
          >
            Convertir
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
