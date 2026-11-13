import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Search, Boxes, History, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Pagination } from '@/components/shared/pagination';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/use-debounce';
import { useWarehouses } from '@/features/warehouses/hooks';
import { useInventoryBalances, useKardex } from '../hooks';
import { MOVEMENT_TYPE_LABEL } from '../labels';
import type { InventoryBalance } from '../service';

const PAGE_SIZE = 15;

const STATUS_BADGE: Record<InventoryBalance['status'], { label: string; variant: 'success' | 'warning' | 'destructive' }> = {
  ok: { label: 'Disponible', variant: 'success' },
  low: { label: 'Bajo mínimo', variant: 'warning' },
  out: { label: 'Agotado', variant: 'destructive' },
};

export function InventoryPage() {
  const [search, setSearch] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [page, setPage] = useState(1);
  const [kardexFor, setKardexFor] = useState<InventoryBalance | null>(null);
  const debounced = useDebounce(search);

  const { data: warehouses } = useWarehouses();
  const { data, isLoading } = useInventoryBalances({
    search: debounced,
    warehouseId,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <>
      <PageHeader
        title="Inventario"
        description="Existencias por producto y almacén, con acceso al Kardex."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Almacén' },
          { label: 'Inventario' },
        ]}
      />

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar producto…"
              className="pl-9"
            />
          </div>
          <Select
            value={warehouseId}
            onChange={(e) => {
              setWarehouseId(e.target.value);
              setPage(1);
            }}
            placeholder="Todos los almacenes"
            options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))}
            className="sm:w-56"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="Sin existencias"
            description="No hay saldos de inventario que coincidan con los filtros."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Producto</th>
                    <th className="px-4 py-3 font-medium">Almacén</th>
                    <th className="px-4 py-3 text-right font-medium">Existencia</th>
                    <th className="px-4 py-3 text-right font-medium">Disponible</th>
                    <th className="px-4 py-3 text-right font-medium">Costo prom.</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.items.map((b) => (
                    <tr key={`${b.productId}-${b.warehouseId}`} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{b.productName}</p>
                        <p className="font-mono text-xs text-muted-foreground">{b.productCode}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{b.warehouseName}</td>
                      <td className="px-4 py-3 text-right font-mono">{b.quantity.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-mono">{b.available.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-mono">{b.averageCost.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={STATUS_BADGE[b.status].variant}>
                          {STATUS_BADGE[b.status].label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setKardexFor(b)}>
                          <History className="size-4" />
                          Kardex
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Dialog
        open={!!kardexFor}
        onClose={() => setKardexFor(null)}
        title="Kardex del producto"
        description={kardexFor ? `${kardexFor.productName} — ${kardexFor.warehouseName}` : ''}
        size="xl"
      >
        {kardexFor && (
          <KardexTable productId={kardexFor.productId} warehouseId={kardexFor.warehouseId} />
        )}
      </Dialog>
    </>
  );
}

function KardexTable({ productId, warehouseId }: { productId: string; warehouseId: string }) {
  const { data, isLoading } = useKardex(productId, warehouseId);

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-9" />
        ))}
      </div>
    );
  }
  if (!data || data.length === 0) {
    return <EmptyState icon={History} title="Sin movimientos registrados" />;
  }

  return (
    <div className="max-h-[60vh] overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-card">
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
            <th className="px-3 py-2 font-medium">Fecha</th>
            <th className="px-3 py-2 font-medium">Tipo</th>
            <th className="px-3 py-2 font-medium">Documento</th>
            <th className="px-3 py-2 text-right font-medium">Entrada</th>
            <th className="px-3 py-2 text-right font-medium">Salida</th>
            <th className="px-3 py-2 text-right font-medium">Saldo</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {data.map((m) => (
            <tr key={m.id}>
              <td className="px-3 py-2 text-xs text-muted-foreground">
                {format(new Date(m.createdAt), 'dd/MM/yy HH:mm', { locale: es })}
              </td>
              <td className="px-3 py-2">{MOVEMENT_TYPE_LABEL[m.movementType]}</td>
              <td className="px-3 py-2 font-mono text-xs">{m.documentNumber ?? '—'}</td>
              <td className="px-3 py-2 text-right font-mono text-success">
                {m.direction === 'in' ? (
                  <span className="inline-flex items-center gap-1">
                    <ArrowDownRight className="size-3" />
                    {m.quantity.toFixed(2)}
                  </span>
                ) : ''}
              </td>
              <td className="px-3 py-2 text-right font-mono text-destructive">
                {m.direction === 'out' ? (
                  <span className="inline-flex items-center gap-1">
                    <ArrowUpRight className="size-3" />
                    {m.quantity.toFixed(2)}
                  </span>
                ) : ''}
              </td>
              <td className="px-3 py-2 text-right font-mono font-medium">
                {m.balanceAfter.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
