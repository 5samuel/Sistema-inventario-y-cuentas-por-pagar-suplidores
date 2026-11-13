import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { FileBarChart } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useSuppliers } from '@/features/suppliers/hooks';
import { useStatement } from '../hooks';
import { INVOICE_STATUS_LABEL, invoiceStatusVariant } from '@/features/supplier-invoices/labels';

export function AccountStatementPage() {
  const [supplierId, setSupplierId] = useState('');
  const { data: suppliers } = useSuppliers({ page: 1, pageSize: 100 });
  const { data: statement, isLoading } = useStatement(supplierId || null);

  const totals = (statement ?? []).reduce(
    (acc, l) => ({
      total: acc.total + l.total,
      paid: acc.paid + l.paidAmount,
      balance: acc.balance + l.balance,
    }),
    { total: 0, paid: 0, balance: 0 },
  );

  return (
    <>
      <PageHeader
        title="Estado de cuenta"
        description="Facturas y saldo consolidado por suplidor."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Cuentas por Pagar' },
          { label: 'Estado de Cuenta' },
        ]}
      />

      <Card className="mb-4 p-4">
        <Select
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
          placeholder="Selecciona un suplidor…"
          options={(suppliers?.items ?? []).map((s) => ({ value: s.id, label: s.legalName }))}
          className="sm:w-80"
        />
      </Card>

      {!supplierId ? (
        <Card>
          <EmptyState icon={FileBarChart} title="Selecciona un suplidor" description="Elige un suplidor para ver su estado de cuenta." />
        </Card>
      ) : isLoading ? (
        <Card className="space-y-3 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </Card>
      ) : !statement || statement.length === 0 ? (
        <Card>
          <EmptyState icon={FileBarChart} title="Sin movimientos" description="Este suplidor no tiene facturas registradas." />
        </Card>
      ) : (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Total facturado</p>
              <p className="mt-1 font-mono text-xl font-semibold">{totals.total.toFixed(2)}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Total pagado</p>
              <p className="mt-1 font-mono text-xl font-semibold text-success">{totals.paid.toFixed(2)}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Saldo pendiente</p>
              <p className="mt-1 font-mono text-xl font-semibold text-primary">{totals.balance.toFixed(2)}</p>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-medium">NCF</th>
                    <th className="px-4 py-3 font-medium">Emisión</th>
                    <th className="px-4 py-3 font-medium">Vencimiento</th>
                    <th className="px-4 py-3 text-right font-medium">Total</th>
                    <th className="px-4 py-3 text-right font-medium">Pagado</th>
                    <th className="px-4 py-3 text-right font-medium">Saldo</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {statement.map((l) => (
                    <tr key={l.invoiceId} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-mono text-xs">{l.invoiceNumber}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {format(new Date(l.issueDate), 'dd MMM yyyy', { locale: es })}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {l.dueDate ? format(new Date(l.dueDate), 'dd MMM yyyy', { locale: es }) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">{l.total.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-mono">{l.paidAmount.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-mono font-medium">{l.balance.toFixed(2)}</td>
                      <td className="px-4 py-3">
                        <Badge variant={invoiceStatusVariant(l.status)}>{INVOICE_STATUS_LABEL[l.status]}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
