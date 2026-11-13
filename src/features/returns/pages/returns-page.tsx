import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Undo2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useReturns } from '../hooks';
import { RETURN_STATUS_LABEL, dispatchStatusVariant } from '@/features/dispatch-orders/labels';

export function ReturnsPage() {
  const { data: returns, isLoading } = useReturns();

  return (
    <>
      <PageHeader
        title="Devoluciones"
        description="Devoluciones de mercancía despachada."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Despacho' },
          { label: 'Devoluciones' },
        ]}
      />

      <Card className="mb-4 border-primary/20 bg-primary/5 p-4">
        <p className="text-sm text-muted-foreground">
          Las devoluciones se registran desde un pedido despachado, en{' '}
          <span className="font-medium text-foreground">Pedidos de despacho → Ver → Registrar devolución</span>.
        </p>
      </Card>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !returns || returns.length === 0 ? (
          <EmptyState icon={Undo2} title="Sin devoluciones" description="Aún no hay devoluciones registradas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Pedido</th>
                  <th className="px-4 py-3 font-medium">Motivo</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {returns.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{r.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.dispatchNumber ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.reason}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(r.returnDate), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={dispatchStatusVariant(r.status)}>{RETURN_STATUS_LABEL[r.status]}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
