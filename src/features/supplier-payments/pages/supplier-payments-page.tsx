import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, Banknote } from 'lucide-react';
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
import { useSuppliers } from '@/features/suppliers/hooks';
import { usePendingInvoices } from '@/features/supplier-invoices/hooks';
import { useSupplierPayments, useCreatePayment } from '../hooks';
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, invoiceStatusVariant } from '@/features/supplier-invoices/labels';
import type { PaymentMethod } from '@/types/database';
import type { PaymentApplication } from '../service';

export function SupplierPaymentsPage() {
  const { can } = usePermissions();
  const canManage = can('supplier_payments.manage');
  const [createOpen, setCreateOpen] = useState(false);
  const { data: payments, isLoading } = useSupplierPayments();

  return (
    <>
      <PageHeader
        title="Pagos a suplidores"
        description="Pagos registrados y su aplicación a facturas."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Cuentas por Pagar' },
          { label: 'Pagos' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              Registrar pago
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
        ) : !payments || payments.length === 0 ? (
          <EmptyState icon={Banknote} title="Sin pagos" description="Aún no hay pagos registrados." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Suplidor</th>
                  <th className="px-4 py-3 font-medium">Método</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 text-right font-medium">Monto</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{p.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3">{p.supplierName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{PAYMENT_METHOD_LABEL[p.method]}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(p.paymentDate), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">{p.amount.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={invoiceStatusVariant(p.status)}>{PAYMENT_STATUS_LABEL[p.status]}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {createOpen && <CreatePaymentDialog onClose={() => setCreateOpen(false)} />}
    </>
  );
}

const METHODS: { value: PaymentMethod; label: string }[] = (
  Object.entries(PAYMENT_METHOD_LABEL) as [PaymentMethod, string][]
).map(([value, label]) => ({ value, label }));

function CreatePaymentDialog({ onClose }: { onClose: () => void }) {
  const { data: suppliers } = useSuppliers({ page: 1, pageSize: 100 });
  const createPayment = useCreatePayment();

  const [supplierId, setSupplierId] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('transfer');
  const [reference, setReference] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [applied, setApplied] = useState<Record<string, string>>({});

  const { data: pending } = usePendingInvoices(supplierId || null);

  const totalApplied = Object.values(applied).reduce((sum, v) => sum + (Number(v) || 0), 0);
  const canSubmit = supplierId && totalApplied > 0;

  const submit = () => {
    const applications: PaymentApplication[] = Object.entries(applied)
      .map(([invoiceId, v]) => ({ invoiceId, amount: Number(v) || 0 }))
      .filter((a) => a.amount > 0);
    createPayment.mutate(
      {
        supplierId,
        method,
        reference,
        currency: 'DOP',
        amount: totalApplied,
        paymentDate,
        notes,
        applications,
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Dialog open onClose={onClose} title="Registrar pago a suplidor" size="xl">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Suplidor" htmlFor="sup" required>
            <Select
              id="sup"
              value={supplierId}
              onChange={(e) => { setSupplierId(e.target.value); setApplied({}); }}
              placeholder="Selecciona…"
              options={(suppliers?.items ?? []).map((s) => ({ value: s.id, label: s.legalName }))}
            />
          </FormField>
          <FormField label="Método" htmlFor="method">
            <Select id="method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} options={METHODS} />
          </FormField>
          <FormField label="Referencia" htmlFor="ref">
            <Input id="ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="No. cheque/transf." />
          </FormField>
        </div>

        {supplierId && (
          <div className="rounded-md border border-border">
            <div className="border-b border-border bg-muted/40 px-4 py-2 text-sm font-medium">
              Facturas pendientes — indica cuánto aplicar a cada una
            </div>
            {!pending || pending.length === 0 ? (
              <p className="p-4 text-sm text-muted-foreground">
                Este suplidor no tiene facturas pendientes.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2 font-medium">NCF</th>
                    <th className="px-4 py-2 text-right font-medium">Saldo</th>
                    <th className="px-4 py-2 text-right font-medium">Aplicar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pending.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2 font-mono text-xs">{inv.invoiceNumber}</td>
                      <td className="px-4 py-2 text-right font-mono">{inv.balance.toFixed(2)}</td>
                      <td className="px-4 py-2 text-right">
                        <Input
                          type="number"
                          min={0}
                          max={inv.balance}
                          step="0.01"
                          value={applied[inv.id] ?? ''}
                          onChange={(e) => setApplied({ ...applied, [inv.id]: e.target.value })}
                          className="ml-auto w-28 text-right"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Fecha del pago" htmlFor="pdate">
            <Input id="pdate" type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
          </FormField>
          <div className="flex items-end justify-end">
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Monto total del pago</p>
              <p className="font-mono text-lg font-semibold">{totalApplied.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <FormField label="Observaciones" htmlFor="notes">
          <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={submit} disabled={!canSubmit} loading={createPayment.isPending}>
            Registrar y aplicar pago
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
