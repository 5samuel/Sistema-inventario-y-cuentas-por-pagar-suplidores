import { useState } from 'react';
import { Plus, Pencil, Trash2, Search, Package } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { Pagination } from '@/components/shared/pagination';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/features/auth/permissions';
import { useDebounce } from '@/hooks/use-debounce';
import { useCategories } from '@/features/catalogs/hooks';
import {
  useProducts,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from '../hooks';
import { ProductForm } from '../product-form';
import type { Product } from '../types';
import type { ProductInput } from '../schemas';

const PAGE_SIZE = 10;

export function ProductsPage() {
  const { can } = usePermissions();
  const canManage = can('products.manage');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { data: categories } = useCategories();
  const { data, isLoading } = useProducts({
    search: debouncedSearch,
    status,
    categoryId,
    page,
    pageSize: PAGE_SIZE,
  });

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);

  const resetPage = () => setPage(1);

  const handleSubmit = (input: ProductInput) => {
    if (editing) {
      updateProduct.mutate(
        { id: editing.id, input },
        { onSuccess: () => setFormOpen(false) },
      );
    } else {
      createProduct.mutate(input, { onSuccess: () => setFormOpen(false) });
    }
  };

  return (
    <>
      <PageHeader
        title="Productos"
        description="Catálogo de productos de la empresa."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Almacén' },
          { label: 'Productos' },
        ]}
        actions={
          canManage && (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus />
              Nuevo producto
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-[1fr_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder="Buscar por nombre, código o barra…"
              className="pl-9"
            />
          </div>
          <Select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              resetPage();
            }}
            placeholder="Todas las categorías"
            options={(categories ?? []).map((c) => ({
              value: c.id,
              label: c.name,
            }))}
            className="sm:w-48"
          />
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              resetPage();
            }}
            placeholder="Todos los estados"
            options={[
              { value: 'active', label: 'Activos' },
              { value: 'inactive', label: 'Inactivos' },
              { value: 'suspended', label: 'Suspendidos' },
            ]}
            className="sm:w-40"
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
            icon={Package}
            title="Sin productos"
            description={
              debouncedSearch || status || categoryId
                ? 'No hay resultados para los filtros aplicados.'
                : 'Aún no has registrado productos.'
            }
            action={
              canManage && !debouncedSearch && !status && !categoryId ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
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
                    <th className="px-4 py-3 font-medium">Código</th>
                    <th className="px-4 py-3 font-medium">Producto</th>
                    <th className="px-4 py-3 font-medium">Categoría</th>
                    <th className="px-4 py-3 font-medium">Control</th>
                    <th className="px-4 py-3 text-right font-medium">Precio ref.</th>
                    <th className="px-4 py-3 font-medium">Estado</th>
                    {canManage && <th className="px-4 py-3" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.items.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-mono text-xs">{p.internalCode}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{p.name}</p>
                        {p.brandName && (
                          <p className="text-xs text-muted-foreground">{p.brandName}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {p.categoryName ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {p.tracksInventory && <Badge variant="outline">Inventario</Badge>}
                          {p.tracksLot && <Badge variant="outline">Lote</Badge>}
                          {p.tracksExpiry && <Badge variant="outline">Vence</Badge>}
                          {!p.tracksInventory && !p.tracksLot && !p.tracksExpiry && (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono">
                        {p.referencePrice.toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      {canManage && (
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditing(p);
                                setFormOpen(true);
                              }}
                              aria-label={`Editar ${p.name}`}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setToDelete(p)}
                              aria-label={`Eliminar ${p.name}`}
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
        title={editing ? 'Editar producto' : 'Nuevo producto'}
        description={editing ? editing.name : 'Registra un nuevo producto.'}
        size="xl"
      >
        <ProductForm
          initial={editing ?? undefined}
          onSubmit={handleSubmit}
          onCancel={() => setFormOpen(false)}
          submitting={createProduct.isPending || updateProduct.isPending}
        />
      </Dialog>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete &&
          deleteProduct.mutate(toDelete.id, {
            onSuccess: () => setToDelete(null),
          })
        }
        title="Eliminar producto"
        message={`¿Eliminar "${toDelete?.name}"? Si tiene movimientos, se conserva su historial y solo se archiva.`}
        confirmLabel="Eliminar"
        variant="destructive"
        loading={deleteProduct.isPending}
      />
    </>
  );
}
