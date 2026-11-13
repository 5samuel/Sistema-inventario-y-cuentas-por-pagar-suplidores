import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { FileText, Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useDeliveryNotes } from '../hooks';
import { deliveryNotesService } from '../service';
import { downloadConducePdf } from '../pdf';
import { toUserMessage } from '@/lib/errors';
import type { DeliveryNote } from '../service';

export function DeliveryNotesPage() {
  const { data: notes, isLoading } = useDeliveryNotes();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownload = async (note: DeliveryNote) => {
    setDownloadingId(note.id);
    try {
      const data = await deliveryNotesService.getConduceData(note.id, note.dispatchId);
      await downloadConducePdf(data);
    } catch (e) {
      toast.error(toUserMessage(e));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Conduces"
        description="Notas de entrega generadas al despachar pedidos."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Despacho' },
          { label: 'Conduces' },
        ]}
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !notes || notes.length === 0 ? (
          <EmptyState icon={FileText} title="Sin conduces" description="Los conduces se generan automáticamente al confirmar un despacho." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Conduce</th>
                  <th className="px-4 py-3 font-medium">Pedido</th>
                  <th className="px-4 py-3 font-medium">Cliente</th>
                  <th className="px-4 py-3 font-medium">Transportista</th>
                  <th className="px-4 py-3 font-medium">Vehículo</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {notes.map((n) => (
                  <tr key={n.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-mono text-xs">{n.documentNumber ?? '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs">{n.dispatchNumber ?? '—'}</td>
                    <td className="px-4 py-3">{n.customerName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{n.carrier ?? '—'}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {n.vehiclePlate ?? '—'}
                      {n.driverName ? ` · ${n.driverName}` : ''}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {format(new Date(n.dispatchedAt), 'dd MMM yyyy', { locale: es })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(n)}
                        disabled={downloadingId === n.id}
                      >
                        {downloadingId === n.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Download className="size-4" />
                        )}
                        PDF
                      </Button>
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
