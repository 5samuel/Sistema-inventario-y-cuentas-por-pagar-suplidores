import { useState } from 'react';
import { Download, TrendingUp, AlertTriangle, ArrowDownWideNarrow } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Tabs } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useWarehouses } from '@/features/warehouses/hooks';
import { useValuation, useLowStock, useTopProducts } from '../hooks';
import { downloadCsv } from '../service';

const fmt = (n: number) =>
  n.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const TABS = [
  { value: 'valuation', label: 'Valorización' },
  { value: 'low-stock', label: 'Bajo mínimo' },
  { value: 'top-products', label: 'Más movidos' },
];

export function ReportsPage() {
  const [tab, setTab] = useState('valuation');

  return (
    <>
      <PageHeader
        title="Reportes"
        description="Análisis de inventario y operaciones, exportables a CSV."
        breadcrumbs={[{ label: 'Inicio', to: '/' }, { label: 'Reportes' }]}
      />
      <div className="mb-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
      </div>
      {tab === 'valuation' && <ValuationReport />}
      {tab === 'low-stock' && <LowStockReport />}
      {tab === 'top-products' && <TopProductsReport />}
    </>
  );
}

function ValuationReport() {
  const [warehouseId, setWarehouseId] = useState('');
  const { data: warehouses } = useWarehouses();
  const { data, isLoading } = useValuation(warehouseId || undefined);

  const grandTotal = (data ?? []).reduce((s, r) => s + r.totalValue, 0);

  const exportCsv = () => {
    downloadCsv(
      'valorizacion-inventario.csv',
      ['Código', 'Producto', 'Almacén', 'Cantidad', 'Costo promedio', 'Valor total'],
      (data ?? []).map((r) => [r.productCode, r.productName, r.warehouseName, r.quantity, r.averageCost, r.totalValue]),
    );
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <Select
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          placeholder="Todos los almacenes"
          options={(warehouses ?? []).map((w) => ({ value: w.id, label: w.name }))}
          className="sm:w-56"
        />
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">
            Valor total: <span className="font-mono font-semibold text-foreground">{fmt(grandTotal)}</span>
          </span>
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={!data || data.length === 0}>
            <Download className="size-4" />
            CSV
          </Button>
        </div>
      </div>
      {isLoading ? (
        <div className="space-y-3 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={TrendingUp} title="Sin existencias valorizadas" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-medium">Producto</th>
                <th className="px-4 py-3 font-medium">Almacén</th>
                <th className="px-4 py-3 text-right font-medium">Cantidad</th>
                <th className="px-4 py-3 text-right font-medium">Costo prom.</th>
                <th className="px-4 py-3 text-right font-medium">Valor total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((r) => (
                <tr key={`${r.productId}-${r.warehouseName}`} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p>{r.productName}</p>
                    <p className="font-mono text-xs text-muted-foreground">{r.productCode}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{r.warehouseName}</td>
                  <td className="px-4 py-3 text-right font-mono">{r.quantity.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-mono">{r.averageCost.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-mono font-medium">{fmt(r.totalValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function LowStockReport() {
  const { data, isLoading } = useLowStock();
  const exportCsv = () => {
    downloadCsv(
      'productos-bajo-minimo.csv',
      ['Código', 'Producto', 'Almacén', 'Existencia', 'Mínimo', 'Punto reorden', 'Déficit'],
      (data ?? []).map((r) => [r.productCode, r.productName, r.warehouseName, r.quantity, r.minStock, r.reorderPoint, r.deficit]),
    );
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-end border-b border-border p-4">
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!data || data.length === 0}>
          <Download className="size-4" />
          CSV
        </Button>
      </div>
      {isLoading ? (
        <div className="space-y-3 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="Ningún producto bajo el mínimo" description="Todo el inventario está en niveles saludables." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-medium">Producto</th>
                <th className="px-4 py-3 font-medium">Almacén</th>
                <th className="px-4 py-3 text-right font-medium">Existencia</th>
                <th className="px-4 py-3 text-right font-medium">Mínimo</th>
                <th className="px-4 py-3 text-right font-medium">Déficit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((r) => (
                <tr key={`${r.productId}-${r.warehouseName}`} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <p>{r.productName}</p>
                    <p className="font-mono text-xs text-muted-foreground">{r.productCode}</p>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{r.warehouseName}</td>
                  <td className="px-4 py-3 text-right font-mono">{r.quantity.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-mono">{r.minStock.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-mono font-medium text-destructive">{r.deficit.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function TopProductsReport() {
  const [days, setDays] = useState('30');
  const { data, isLoading } = useTopProducts(Number(days));
  const exportCsv = () => {
    downloadCsv(
      'productos-mas-movidos.csv',
      ['Código', 'Producto', 'Salidas', 'Movimientos'],
      (data ?? []).map((r) => [r.productCode, r.productName, r.outQuantity, r.movementCount]),
    );
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
        <Select
          value={days}
          onChange={(e) => setDays(e.target.value)}
          options={[
            { value: '7', label: 'Últimos 7 días' },
            { value: '30', label: 'Últimos 30 días' },
            { value: '90', label: 'Últimos 90 días' },
          ]}
          className="sm:w-48"
        />
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={!data || data.length === 0}>
          <Download className="size-4" />
          CSV
        </Button>
      </div>
      {isLoading ? (
        <div className="space-y-3 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
      ) : !data || data.length === 0 ? (
        <EmptyState icon={ArrowDownWideNarrow} title="Sin movimientos de salida" description="No hubo salidas en el período seleccionado." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">Producto</th>
                <th className="px-4 py-3 text-right font-medium">Salidas (unid.)</th>
                <th className="px-4 py-3 text-right font-medium">Movimientos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((r, i) => (
                <tr key={r.productId} className="hover:bg-muted/30">
                  <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                  <td className="px-4 py-3">
                    <p>{r.productName}</p>
                    <p className="font-mono text-xs text-muted-foreground">{r.productCode}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-medium">{r.outQuantity.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-mono">{r.movementCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
