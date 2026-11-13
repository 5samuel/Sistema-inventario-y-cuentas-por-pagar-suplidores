import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { PackageCheck } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { useGoodsReceipts } from '../hooks';
import { GR_STATUS_LABEL, poStatusVariant } from '@/features/purchase-orders/labels';
import { AttachmentsPanel } from '../attachments-panel';
import { usePermissions } from '@/features/auth/permissions';
import type { GoodsReceipt } from '../service';

export function GoodsReceiptsPage() {
  const { data: receipts, isLoading } = useGoodsReceipts();
  const { can } = usePermissions();
  const [detail, setDetail] = useState<GoodsReceipt | null>(null);

  return (
    <>
      <PageHeader
        title="Recepción de mercancía"
        description="Recepciones registradas contra órdenes de compra."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Compras' },
          { label: 'Recepción de Mercancía' },
        ]}
      />

      <Card className="mb-4 border-primary/20 bg-primary/5 p-4">
        <p className="text-sm text-muted-foreground">
          Las recepciones se registran desde una orden de compra aprobada, en{' '}
          <span className="font-medium text-foreground">Órdenes de compra → Ver → Registrar recepción</span>.
          Aquí se listan las recepciones ya confirmadas.
        </p>
      </Card>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !receipts || receipts.length === 0 ? (
          <EmptyState icon={PackageCheck} title="Sin recepciones" description="Aún no hay recepciones registradas." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Número</th>
                  <th className="px-4 py-3 font-medium">Orden</th>
                  <th className="px-4 py-3 font-medium">Almacén</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {receipts.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{r.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs">{r.orderNumber ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.warehouseName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(r.receiptDate), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={poStatusVariant(r.status)}>{GR_STATUS_LABEL[r.status]}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setDetail(r)}>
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

      {detail && (
        <Dialog
          open
          onClose={() => setDetail(null)}
          title={`Recepción ${detail.documentNumber ?? ''}`}
          description={`Orden ${detail.orderNumber ?? ''} — ${detail.warehouseName}`}
          size="lg"
        >
          <AttachmentsPanel receiptId={detail.id} canManage={can('goods_receipts.manage')} />
        </Dialog>
      )}
    </>
  );
}
