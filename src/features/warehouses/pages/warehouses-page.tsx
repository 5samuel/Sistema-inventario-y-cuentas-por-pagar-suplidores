import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Pencil, Trash2, Warehouse as WarehouseIcon } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { FormField } from '@/components/forms/form-field';
import { usePermissions } from '@/features/auth/permissions';
import {
  useWarehouses,
  useBranches,
  useCreateWarehouse,
  useUpdateWarehouse,
  useDeleteWarehouse,
} from '../hooks';
import { warehouseSchema, type WarehouseFormInput } from '../schemas';
import type { Warehouse, WarehouseInput } from '../service';

const STATUSES = [
  { value: 'active', label: 'Activo' },
  { value: 'inactive', label: 'Inactivo' },
  { value: 'suspended', label: 'Suspendido' },
];

export function WarehousesPage() {
  const { can } = usePermissions();
  const canManage = can('warehouses.manage');

  const { data: warehouses, isLoading } = useWarehouses();
  const { data: branches } = useBranches();
  const createW = useCreateWarehouse();
  const updateW = useUpdateWarehouse();
  const deleteW = useDeleteWarehouse();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [toDelete, setToDelete] = useState<Warehouse | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<WarehouseFormInput>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: {
      branchId: '',
      code: '',
      name: '',
      description: '',
      address: '',
      responsible: '',
      status: 'active',
    },
  });

  const openCreate = () => {
    setEditing(null);
    reset({
      branchId: '',
      code: '',
      name: '',
      description: '',
      address: '',
      responsible: '',
      status: 'active',
    });
    setFormOpen(true);
  };

  const openEdit = (w: Warehouse) => {
    setEditing(w);
    reset({
      branchId: w.branchId ?? '',
      code: w.code,
      name: w.name,
      description: w.description ?? '',
      address: w.address ?? '',
      responsible: w.responsible ?? '',
      status: w.status as WarehouseFormInput['status'],
    });
    setFormOpen(true);
  };

  const onSubmit = (values: WarehouseFormInput) => {
    const input: WarehouseInput = {
      branchId: values.branchId ?? '',
      code: values.code,
      name: values.name,
      description: values.description ?? '',
      address: values.address ?? '',
      responsible: values.responsible ?? '',
      status: values.status,
    };
    if (editing) {
      updateW.mutate({ id: editing.id, input }, { onSuccess: () => setFormOpen(false) });
    } else {
      createW.mutate(input, { onSuccess: () => setFormOpen(false) });
    }
  };

  return (
    <>
      <PageHeader
        title="Almacenes"
        description="Ubicaciones físicas de almacenamiento."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Almacén' },
          { label: 'Almacenes' },
        ]}
        actions={
          canManage && (
            <Button onClick={openCreate}>
              <Plus />
              Nuevo almacén
            </Button>
          )
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : !warehouses || warehouses.length === 0 ? (
        <Card>
          <EmptyState
            icon={WarehouseIcon}
            title="Sin almacenes"
            description="Aún no has registrado almacenes."
            action={
              canManage ? (
                <Button variant="outline" onClick={openCreate}>
                  <Plus />
                  Crear el primero
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {warehouses.map((w) => (
            <Card key={w.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
                    <WarehouseIcon className="size-5 text-primary" aria-hidden />
                  </span>
                  <div>
                    <p className="font-medium">{w.name}</p>
                    <p className="font-mono text-xs text-muted-foreground">{w.code}</p>
                  </div>
                </div>
                <StatusBadge status={w.status} />
              </div>
              <dl className="mt-4 space-y-1 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Sucursal</dt>
                  <dd className="text-right">{w.branchName ?? '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Responsable</dt>
                  <dd className="text-right">{w.responsible ?? '—'}</dd>
                </div>
              </dl>
              {canManage && (
                <div className="mt-4 flex justify-end gap-1 border-t border-border pt-3">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(w)} aria-label={`Editar ${w.name}`}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setToDelete(w)} aria-label={`Eliminar ${w.name}`}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Editar almacén' : 'Nuevo almacén'}
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Código" htmlFor="code" error={errors.code?.message} required>
              <Input id="code" {...register('code')} aria-invalid={!!errors.code} />
            </FormField>
            <FormField label="Sucursal" htmlFor="branchId" error={errors.branchId?.message}>
              <Select
                id="branchId"
                options={(branches ?? []).map((b) => ({ value: b.id, label: b.name }))}
                placeholder="Sin sucursal"
                {...register('branchId')}
              />
            </FormField>
          </div>
          <FormField label="Nombre" htmlFor="name" error={errors.name?.message} required>
            <Input id="name" {...register('name')} aria-invalid={!!errors.name} />
          </FormField>
          <FormField label="Descripción" htmlFor="description" error={errors.description?.message}>
            <Textarea id="description" rows={2} {...register('description')} />
          </FormField>
          <FormField label="Dirección" htmlFor="address" error={errors.address?.message}>
            <Input id="address" {...register('address')} />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Responsable" htmlFor="responsible" error={errors.responsible?.message}>
              <Input id="responsible" {...register('responsible')} />
            </FormField>
            <FormField label="Estado" htmlFor="status" error={errors.status?.message} required>
              <Select id="status" options={STATUSES} {...register('status')} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" loading={createW.isPending || updateW.isPending}>
              {editing ? 'Guardar cambios' : 'Crear almacén'}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete && deleteW.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })
        }
        title="Eliminar almacén"
        message={`¿Eliminar "${toDelete?.name}"? Se archiva y deja de estar disponible.`}
        confirmLabel="Eliminar"
        variant="destructive"
        loading={deleteW.isPending}
      />
    </>
  );
}
