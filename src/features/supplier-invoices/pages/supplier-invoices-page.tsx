import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, Receipt } from 'lucide-react';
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
import { useSupplierInvoices, useCreateInvoice } from '../hooks';
import { INVOICE_STATUS_LABEL, invoiceStatusVariant } from '../labels';

export function SupplierInvoicesPage() {
  const { can } = usePermissions();
  const canManage = can('supplier_invoices.manage');
  const [statusFilter, setStatusFilter] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const { data: invoices, isLoading } = useSupplierInvoices({ status: statusFilter || undefined });

  const totalDebt = (invoices ?? [])
    .filter((i) => i.status === 'pending' || i.status === 'partially_paid')
    .reduce((sum, i) => sum + i.balance, 0);

  return (
    <>
      <PageHeader
        title="Facturas de suplidores"
        description="Facturas por pagar y su saldo pendiente."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Cuentas por Pagar' },
          { label: 'Facturas de Suplidores' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus />
              Registrar factura
            </Button>
          )
        }
      />

      {totalDebt > 0 && (
        <Card className="mb-4 flex items-center justify-between p-4">
          <span className="text-sm text-muted-foreground">Deuda pendiente total (facturas visibles)</span>
          <span className="font-mono text-lg font-semibold">{totalDebt.toFixed(2)}</span>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="border-b border-border p-4">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="Todos los estados"
            options={Object.entries(INVOICE_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
            className="sm:w-56"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !invoices || invoices.length === 0 ? (
          <EmptyState icon={Receipt} title="Sin facturas" description="Aún no hay facturas registradas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">NCF</th>
                  <th className="px-4 py-3 font-medium">Suplidor</th>
                  <th className="px-4 py-3 font-medium">Emisión</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 text-right font-medium">Saldo</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs">{inv.invoiceNumber}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">{inv.documentNumber}</p>
                    </td>
                    <td className="px-4 py-3">{inv.supplierName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(inv.issueDate), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">{inv.total.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right font-mono font-medium">{inv.balance.toFixed(2)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={invoiceStatusVariant(inv.status)}>{INVOICE_STATUS_LABEL[inv.status]}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {createOpen && <CreateInvoiceDialog onClose={() => setCreateOpen(false)} />}
    </>
  );
}

function CreateInvoiceDialog({ onClose }: { onClose: () => void }) {
  const { data: suppliers } = useSuppliers({ page: 1, pageSize: 100 });
  const createInvoice = useCreateInvoice();

  const [supplierId, setSupplierId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [dueDate, setDueDate] = useState('');
  const [subtotal, setSubtotal] = useState('');
  const [taxTotal, setTaxTotal] = useState('');
  const [notes, setNotes] = useState('');

  const sub = Number(subtotal) || 0;
  const tax = Number(taxTotal) || 0;
  const total = sub + tax;
  const canSubmit = supplierId && invoiceNumber.trim() && total > 0;

  return (
    <Dialog open onClose={onClose} title="Registrar factura de suplidor" size="lg">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Suplidor" htmlFor="sup" required>
            <Select id="sup" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} placeholder="Selecciona…" options={(suppliers?.items ?? []).map((s) => ({ value: s.id, label: s.legalName }))} />
          </FormField>
          <FormField label="NCF / número de factura" htmlFor="ncf" required>
            <Input id="ncf" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
          </FormField>
          <FormField label="Fecha de emisión" htmlFor="issue" required>
            <Input id="issue" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
          </FormField>
          <FormField label="Fecha de vencimiento" htmlFor="due">
            <Input id="due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </FormField>
          <FormField label="Subtotal" htmlFor="sub" required>
            <Input id="sub" type="number" min={0} step="0.01" value={subtotal} onChange={(e) => setSubtotal(e.target.value)} />
          </FormField>
          <FormField label="ITBIS / impuestos" htmlFor="tax">
            <Input id="tax" type="number" min={0} step="0.01" value={taxTotal} onChange={(e) => setTaxTotal(e.target.value)} />
          </FormField>
        </div>

        <div className="flex items-center justify-between rounded-md bg-muted/50 px-4 py-3">
          <span className="text-sm font-medium">Total factura</span>
          <span className="font-mono text-lg font-semibold">{total.toFixed(2)}</span>
        </div>

        <FormField label="Observaciones" htmlFor="notes">
          <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </FormField>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button
            onClick={() =>
              createInvoice.mutate(
                {
                  supplierId,
                  orderId: null,
                  invoiceNumber,
                  currency: 'DOP',
                  issueDate,
                  dueDate: dueDate || null,
                  subtotal: sub,
                  taxTotal: tax,
                  total,
                  notes,
                },
                { onSuccess: onClose },
              )
            }
            disabled={!canSubmit}
            loading={createInvoice.isPending}
          >
            Registrar factura
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
