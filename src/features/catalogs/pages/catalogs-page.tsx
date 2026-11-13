import { useState } from 'react';
import { Plus, Tag, Bookmark, Ruler } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { Tabs } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { FormField } from '@/components/forms/form-field';
import { usePermissions } from '@/features/auth/permissions';
import {
  useCategories,
  useBrands,
  useUnits,
  useCreateCategory,
  useCreateBrand,
  useCreateUnit,
} from '../hooks';

type Tab = 'categories' | 'brands' | 'units';

const TABS = [
  { value: 'categories', label: 'Categorías' },
  { value: 'brands', label: 'Marcas' },
  { value: 'units', label: 'Unidades de medida' },
];

export function CatalogsPage() {
  const { can } = usePermissions();
  const canManage = can('products.manage') || can('settings.manage');
  const [tab, setTab] = useState<Tab>('categories');
  const [dialogOpen, setDialogOpen] = useState(false);

  const categories = useCategories();
  const brands = useBrands();
  const units = useUnits();

  const createCategory = useCreateCategory();
  const createBrand = useCreateBrand();
  const createUnit = useCreateUnit();

  // Estado del formulario de alta rápida (campos compartidos).
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [abbr, setAbbr] = useState('');

  const resetForm = () => {
    setCode('');
    setName('');
    setAbbr('');
  };

  const submit = () => {
    if (tab === 'categories') {
      createCategory.mutate(
        { code, name },
        { onSuccess: () => { setDialogOpen(false); resetForm(); } },
      );
    } else if (tab === 'brands') {
      createBrand.mutate(
        { code, name },
        { onSuccess: () => { setDialogOpen(false); resetForm(); } },
      );
    } else {
      createUnit.mutate(
        { code, name, abbreviation: abbr },
        { onSuccess: () => { setDialogOpen(false); resetForm(); } },
      );
    }
  };

  const isLoading =
    (tab === 'categories' && categories.isLoading) ||
    (tab === 'brands' && brands.isLoading) ||
    (tab === 'units' && units.isLoading);

  const isPending =
    createCategory.isPending || createBrand.isPending || createUnit.isPending;

  const renderRows = () => {
    if (tab === 'categories') {
      const items = categories.data ?? [];
      if (items.length === 0) return <EmptyState icon={Tag} title="Sin categorías" />;
      return (
        <TableShell headers={['Código', 'Nombre', 'Estado']}>
          {items.map((c) => (
            <tr key={c.id} className="hover:bg-muted/30">
              <td className="px-4 py-3 font-mono text-xs">{c.code}</td>
              <td className="px-4 py-3 font-medium">{c.name}</td>
              <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
            </tr>
          ))}
        </TableShell>
      );
    }
    if (tab === 'brands') {
      const items = brands.data ?? [];
      if (items.length === 0) return <EmptyState icon={Bookmark} title="Sin marcas" />;
      return (
        <TableShell headers={['Código', 'Nombre', 'Estado']}>
          {items.map((b) => (
            <tr key={b.id} className="hover:bg-muted/30">
              <td className="px-4 py-3 font-mono text-xs">{b.code}</td>
              <td className="px-4 py-3 font-medium">{b.name}</td>
              <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
            </tr>
          ))}
        </TableShell>
      );
    }
    const items = units.data ?? [];
    if (items.length === 0) return <EmptyState icon={Ruler} title="Sin unidades" />;
    return (
      <TableShell headers={['Código', 'Nombre', 'Abrev.', 'Estado']}>
        {items.map((u) => (
          <tr key={u.id} className="hover:bg-muted/30">
            <td className="px-4 py-3 font-mono text-xs">{u.code}</td>
            <td className="px-4 py-3 font-medium">{u.name}</td>
            <td className="px-4 py-3">{u.abbreviation}</td>
            <td className="px-4 py-3"><StatusBadge status={u.status} /></td>
          </tr>
        ))}
      </TableShell>
    );
  };

  const dialogTitle =
    tab === 'categories'
      ? 'Nueva categoría'
      : tab === 'brands'
        ? 'Nueva marca'
        : 'Nueva unidad de medida';

  return (
    <>
      <PageHeader
        title="Catálogos"
        description="Categorías, marcas y unidades de medida de los productos."
        breadcrumbs={[
          { label: 'Inicio', to: '/' },
          { label: 'Configuración' },
          { label: 'Catálogos' },
        ]}
        actions={
          canManage && (
            <Button onClick={() => { resetForm(); setDialogOpen(true); }}>
              <Plus />
              Agregar
            </Button>
          )
        }
      />

      <Card className="overflow-hidden">
        <div className="px-4 pt-2">
          <Tabs tabs={TABS} value={tab} onChange={(v) => setTab(v as Tab)} />
        </div>
        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10" />
            ))}
          </div>
        ) : (
          renderRows()
        )}
      </Card>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={dialogTitle}
        size="sm"
      >
        <div className="space-y-4">
          <FormField label="Código" htmlFor="code" required>
            <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} />
          </FormField>
          <FormField label="Nombre" htmlFor="name" required>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          {tab === 'units' && (
            <FormField label="Abreviatura" htmlFor="abbr" required>
              <Input id="abbr" value={abbr} onChange={(e) => setAbbr(e.target.value)} placeholder="ej. kg, un, cja" />
            </FormField>
          )}
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button
              onClick={submit}
              loading={isPending}
              disabled={!code.trim() || !name.trim() || (tab === 'units' && !abbr.trim())}
            >
              Crear
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

/** Envoltorio de tabla simple reutilizado por las tres pestañas. */
function TableShell({
  headers,
  children,
}: {
  headers: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
            {headers.map((h) => (
              <th key={h} className="px-4 py-3 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}
