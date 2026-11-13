import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, Truck } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { Pagination } from '@/components/shared/pagination';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/permissions';
import { useDebounce } from '@/hooks/use-debounce';
import {
  useSuppliers,
  useCreateSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
} from '../hooks';
import { SupplierForm } from '../supplier-form';
import type { Supplier } from '../types';
import type { SupplierInput } from '../schemas';

const PAGE_SIZE = 10;

export function SuppliersPage() {
  const { can } = usePermissions();
  const canManage = can('suppliers.manage');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading } = useSuppliers({
    search: debouncedSearch,
    status,
    page,
    pageSize: PAGE_SIZE,
  });

  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();
  const deleteSupplier = useDeleteSupplier();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [toDelete, setToDelete] = useState<Supplier | null>(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (s: Supplier) => {
    setEditing(s);
    setFormOpen(true);
  };

  const handleSubmit = (input: SupplierInput) => {
    if (editing) {
      updateSupplier.mutate(
        { id: editing.id, input },
        { onSuccess: () => setFormOpen(false) },
      );
    } else {
      createSupplier.mutate(input, { onSuccess: () => setFormOpen(false) });
    }
  };

  return (
    <>
      <PageHeader
        title="Suplidores"
        description="Proveedores de mercancía y servicios."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Compras' },
          { label: 'Suplidores' },
        ]}
        actions={
          canManage && (
            <Button onClick={openCreate}>
              <Plus />
              Nuevo suplidor
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        {/* Barra de filtros */}
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por razón social, nombre comercial o RNC…"
              className="pl-9"
            />
          </div>
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            placeholder="Todos los estados"
            options={[
              { value: 'active', label: 'Activos' },
              { value: 'suspended', label: 'Suspendidos' },
              { value: 'inactive', label: 'Inactivos' },
            ]}
            className="sm:w-48"
          />
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="Sin suplidores"
            description={
              debouncedSearch || status
                ? 'No hay resultados para los filtros aplicados.'
                : 'Aún no has registrado suplidores.'
            }
            action={
              canManage && !debouncedSearch && !status ? (
                <Button onClick={openCreate} variant="outline">
                  <Plus />
                  Crear el primero
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Razón social</th>
                    <th className="px-4 py-3 font-medium">RNC / Cédula</th>
                    <th className="px-4 py-3 font-medium">Contacto</th>
                    <th className="px-4 py-3 font-medium">Crédito</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    {canManage && <th className="px-4 py-3" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.items.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <p className="font-medium">{s.legalName}</p>
                        {s.commercialName && (
                          <p className="text-xs text-muted-foreground">
                            {s.commercialName}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {s.taxId ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {s.phone ?? s.email ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {s.creditDays > 0 ? `${s.creditDays} días` : 'Contado'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={s.status} />
                      </td>
                      {canManage && (
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEdit(s)}
                              aria-label={`Editar ${s.legalName}`}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setToDelete(s)}
                              aria-label={`Eliminar ${s.legalName}`}
                            >
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={data.total}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar suplidor' : 'Nuevo suplidor'}
        description={
          editing ? editing.legalName : 'Registra un nuevo proveedor.'
        }
        size="lg"
      >
        <SupplierForm
          initial={editing ?? undefined}
          onSubmit={handleSubmit}
          onCancel={() => setFormOpen(false)}
          submitting={createSupplier.isPending || updateSupplier.isPending}
        />
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete &&
          deleteSupplier.mutate(toDelete.id, {
            onSuccess: () => setToDelete(null),
          })
        }
        title="Eliminar suplidor"
        message={`¿Eliminar a "${toDelete?.legalName}"? El registro se archiva y deja de aparecer en los listados.`}
        confirmLabel="Eliminar"
        variant="destructive"
        loading={deleteSupplier.isPending}
      />
    </>
  );
}
