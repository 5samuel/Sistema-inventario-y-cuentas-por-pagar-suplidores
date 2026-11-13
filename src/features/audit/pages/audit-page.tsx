import { useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { History, Plus, Pencil, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Pagination } from '@/components/shared/pagination';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuditLogs } from '../hooks';
import { TABLE_LABELS } from '../service';
import type { AuditEntry } from '../service';

const PAGE_SIZE = 20;

const OP_META: Record<AuditEntry['operation'], { label: string; variant: 'success' | 'warning' | 'destructive'; icon: typeof Plus }> = {
  INSERT: { label: 'Creación', variant: 'success', icon: Plus },
  UPDATE: { label: 'Modificación', variant: 'warning', icon: Pencil },
  DELETE: { label: 'Eliminación', variant: 'destructive', icon: Trash2 },
};

export function AuditPage() {
  const [tableName, setTableName] = useState('');
  const [operation, setOperation] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useAuditLogs({
    tableName: tableName || undefined,
    operation: operation || undefined,
    page,
    pageSize: PAGE_SIZE,
  });

  return (
    <>
      <PageHeader
        title="Auditoría"
        description="Bitácora de cambios en los registros del sistema."
        breadcrumbs={[{ label: 'Inicio', to: '/' }, { label: 'Sistema' }, { label: 'Auditoría' }]}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-3 border-b border-border p-4">
          <Select
            value={tableName}
            onChange={(e) => { setTableName(e.target.value); setPage(1); }}
            placeholder="Todos los módulos"
            options={Object.entries(TABLE_LABELS).map(([value, label]) => ({ value, label }))}
            className="sm:w-64"
          />
          <Select
            value={operation}
            onChange={(e) => { setOperation(e.target.value); setPage(1); }}
            placeholder="Todas las operaciones"
            options={[
              { value: 'INSERT', label: 'Creación' },
              { value: 'UPDATE', label: 'Modificación' },
              { value: 'DELETE', label: 'Eliminación' },
            ]}
            className="sm:w-52"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-11" />)}
          </div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState icon={History} title="Sin registros de auditoría" description="Aún no hay cambios registrados con estos filtros." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Fecha</th>
                    <th className="px-4 py-3 font-medium">Módulo</th>
                    <th className="px-4 py-3 font-medium">Operación</th>
                    <th className="px-4 py-3 font-medium">Campos modificados</th>
                    <th className="px-4 py-3 font-medium">Usuario</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.items.map((e) => {
                    const meta = OP_META[e.operation];
                    return (
                      <tr key={e.id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {format(new Date(e.performedAt), 'dd/MM/yy HH:mm:ss', { locale: es })}
                        </td>
                        <td className="px-4 py-3">{TABLE_LABELS[e.tableName] ?? e.tableName}</td>
                        <td className="px-4 py-3">
                          <Badge variant={meta.variant}>
                            <meta.icon className="size-3" />
                            {meta.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {e.changedFields && e.changedFields.length > 0
                            ? e.changedFields.slice(0, 5).join(', ') + (e.changedFields.length > 5 ? '…' : '')
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{e.performedByName ?? 'Sistema'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPageChange={setPage} />
          </>
        )}
      </Card>
    </>
  );
}
