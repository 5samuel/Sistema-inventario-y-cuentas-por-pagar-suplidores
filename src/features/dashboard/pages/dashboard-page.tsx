import {
  Package,
  DollarSign,
  AlertTriangle,
  PackageX,
  ShoppingCart,
  Truck,
  Receipt,
  CalendarClock,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useDashboardKpis, usePurchasesByMonth, useApAging } from '../hooks';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

const fmt = (n: number) =>
  n.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtInt = (n: number) => n.toLocaleString('es-DO');

interface KpiDef {
  key: string;
  label: string;
  icon: LucideIcon;
  tone: 'primary' | 'success' | 'warning' | 'destructive';
  format: 'int' | 'money';
}

const TONES: Record<KpiDef['tone'], string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  destructive: 'bg-destructive/10 text-destructive',
};

export function DashboardPage() {
  const { data: kpis, isLoading } = useDashboardKpis();
  const { data: purchases } = usePurchasesByMonth();
  const { data: aging } = useApAging();

  const cards: (KpiDef & { value: number })[] = [
    { key: 'active', label: 'Productos activos', icon: Package, tone: 'primary', format: 'int', value: kpis?.activeProducts ?? 0 },
    { key: 'value', label: 'Valor del inventario', icon: DollarSign, tone: 'success', format: 'money', value: kpis?.inventoryValue ?? 0 },
    { key: 'low', label: 'Productos bajo mínimo', icon: AlertTriangle, tone: 'warning', format: 'int', value: kpis?.lowStockCount ?? 0 },
    { key: 'out', label: 'Productos agotados', icon: PackageX, tone: 'destructive', format: 'int', value: kpis?.outOfStockCount ?? 0 },
    { key: 'po', label: 'Órdenes por recibir', icon: ShoppingCart, tone: 'primary', format: 'int', value: kpis?.pendingPoCount ?? 0 },
    { key: 'disp', label: 'Despachos pendientes', icon: Truck, tone: 'primary', format: 'int', value: kpis?.pendingDispatchCount ?? 0 },
    { key: 'inv', label: 'Facturas por pagar', icon: Receipt, tone: 'warning', format: 'int', value: kpis?.openInvoicesCount ?? 0 },
    { key: 'overdue', label: 'Saldo vencido', icon: CalendarClock, tone: 'destructive', format: 'money', value: kpis?.overdueBalance ?? 0 },
  ];

  const chartData = (purchases ?? []).map((p) => ({
    label: format(new Date(p.month), 'MMM', { locale: es }),
    total: p.total,
  }));

  const agingData = aging
    ? [
        { label: 'Por vencer', value: aging.current, color: 'var(--color-success)' },
        { label: '1-30 días', value: aging.d1_30, color: 'var(--color-warning)' },
        { label: '31-60 días', value: aging.d31_60, color: 'var(--color-warning)' },
        { label: '61-90 días', value: aging.d61_90, color: 'var(--color-destructive)' },
        { label: '+90 días', value: aging.over90, color: 'var(--color-destructive)' },
      ]
    : [];

  return (
    <>
      <PageHeader
        title="Panel principal"
        description="Resumen operativo y financiero de la empresa."
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.key}>
            <CardContent className="flex items-start justify-between p-5">
              <div>
                <p className="text-sm text-muted-foreground">{c.label}</p>
                {isLoading ? (
                  <Skeleton className="mt-2 h-8 w-20" />
                ) : (
                  <p className="mt-1 text-2xl font-semibold tracking-tight">
                    {c.format === 'money' ? fmt(c.value) : fmtInt(c.value)}
                  </p>
                )}
              </div>
              <span className={cn('grid size-10 place-items-center rounded-lg', TONES[c.tone])}>
                <c.icon className="size-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Deuda total destacada */}
      {kpis && kpis.payableBalance > 0 && (
        <Card className="mt-4">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <p className="text-sm text-muted-foreground">Saldo total por pagar a suplidores</p>
              <p className="mt-1 text-3xl font-semibold text-primary">{fmt(kpis.payableBalance)}</p>
            </div>
            {kpis.overdueBalance > 0 && (
              <div className="rounded-lg bg-destructive/10 px-4 py-2 text-destructive">
                <p className="text-xs uppercase tracking-wide">Vencido</p>
                <p className="text-lg font-semibold">{fmt(kpis.overdueBalance)}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* Compras por mes */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-4 font-medium">Compras por mes (últimos 12 meses)</h3>
            {chartData.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Aún no hay órdenes de compra registradas.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={48}
                    tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                  <Tooltip
                    formatter={(v: number) => [fmt(v), 'Total']}
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  />
                  <Bar dataKey="total" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Antigüedad de CxP */}
        <Card>
          <CardContent className="p-5">
            <h3 className="mb-4 font-medium">Antigüedad de cuentas por pagar</h3>
            {agingData.every((a) => a.value === 0) ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No hay saldos pendientes.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={agingData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                  <XAxis type="number" tick={{ fontSize: 12 }} tickLine={false} axisLine={false}
                    tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                  <YAxis type="category" dataKey="label" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} width={80} />
                  <Tooltip formatter={(v: number) => [fmt(v), 'Saldo']} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {agingData.map((a, i) => (
                      <Cell key={i} fill={a.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
