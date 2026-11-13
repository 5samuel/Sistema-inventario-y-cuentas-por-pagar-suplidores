import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productSchema, type ProductInput } from './schemas';
import type { Product } from './types';
import { useCategories, useBrands, useUnits } from '@/features/catalogs/hooks';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { FormField } from '@/components/forms/form-field';
import { Label } from '@/components/ui/label';

interface ProductFormProps {
  initial?: Product;
  onSubmit: (input: ProductInput) => void;
  onCancel: () => void;
  submitting: boolean;
}

const PRODUCT_TYPES = [
  { value: 'good', label: 'Bien' },
  { value: 'service', label: 'Servicio' },
  { value: 'consumable', label: 'Consumible' },
];
const STATUSES = [
  { value: 'active', label: 'Activo' },
  { value: 'inactive', label: 'Inactivo' },
  { value: 'suspended', label: 'Suspendido' },
];

export function ProductForm({
  initial,
  onSubmit,
  onCancel,
  submitting,
}: ProductFormProps) {
  const { data: categories } = useCategories();
  const { data: brands } = useBrands();
  const { data: units } = useUnits();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ProductInput>({
    resolver: zodResolver(productSchema),
    defaultValues: initial
      ? {
          internalCode: initial.internalCode,
          barcode: initial.barcode ?? '',
          name: initial.name,
          description: initial.description ?? '',
          categoryId: initial.categoryId ?? '',
          brandId: initial.brandId ?? '',
          unitId: initial.unitId ?? '',
          productType: initial.productType,
          tracksInventory: initial.tracksInventory,
          tracksLot: initial.tracksLot,
          tracksExpiry: initial.tracksExpiry,
          minStock: initial.minStock,
          maxStock: initial.maxStock,
          reorderPoint: initial.reorderPoint,
          lastCost: initial.lastCost,
          referencePrice: initial.referencePrice,
          weight: initial.weight ?? '',
          volume: initial.volume ?? '',
          status: initial.status,
        }
      : {
          internalCode: '',
          barcode: '',
          name: '',
          description: '',
          categoryId: '',
          brandId: '',
          unitId: '',
          productType: 'good',
          tracksInventory: true,
          tracksLot: false,
          tracksExpiry: false,
          minStock: 0,
          maxStock: 0,
          reorderPoint: 0,
          lastCost: 0,
          referencePrice: 0,
          weight: '',
          volume: '',
          status: 'active',
        },
  });

  const catOptions = (categories ?? []).map((c) => ({ value: c.id, label: c.name }));
  const brandOptions = (brands ?? []).map((b) => ({ value: b.id, label: b.name }));
  const unitOptions = (units ?? []).map((u) => ({
    value: u.id,
    label: `${u.name} (${u.abbreviation})`,
  }));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {/* General */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground">General</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Código interno" htmlFor="internalCode" error={errors.internalCode?.message} required>
            <Input id="internalCode" {...register('internalCode')} aria-invalid={!!errors.internalCode} />
          </FormField>
          <FormField label="Código de barra" htmlFor="barcode" error={errors.barcode?.message}>
            <Input id="barcode" {...register('barcode')} />
          </FormField>
        </div>
        <FormField label="Nombre" htmlFor="name" error={errors.name?.message} required>
          <Input id="name" {...register('name')} aria-invalid={!!errors.name} />
        </FormField>
        <FormField label="Descripción" htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" rows={2} {...register('description')} />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Categoría" htmlFor="categoryId" error={errors.categoryId?.message}>
            <Select id="categoryId" options={catOptions} placeholder="Sin categoría" {...register('categoryId')} />
          </FormField>
          <FormField label="Marca" htmlFor="brandId" error={errors.brandId?.message}>
            <Select id="brandId" options={brandOptions} placeholder="Sin marca" {...register('brandId')} />
          </FormField>
          <FormField label="Unidad de medida" htmlFor="unitId" error={errors.unitId?.message}>
            <Select id="unitId" options={unitOptions} placeholder="Sin unidad" {...register('unitId')} />
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tipo de producto" htmlFor="productType" error={errors.productType?.message}>
            <Select id="productType" options={PRODUCT_TYPES} {...register('productType')} />
          </FormField>
          <FormField label="Estado" htmlFor="status" error={errors.status?.message}>
            <Select id="status" options={STATUSES} {...register('status')} />
          </FormField>
        </div>
      </section>

      {/* Control de inventario */}
      <section className="space-y-4 border-t border-border pt-5">
        <h3 className="text-sm font-semibold text-muted-foreground">Control de inventario</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Controller
            control={control}
            name="tracksInventory"
            render={({ field }) => (
              <label className="flex items-center gap-3 rounded-md border border-border p-3">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
                <span className="text-sm">Controla inventario</span>
              </label>
            )}
          />
          <Controller
            control={control}
            name="tracksLot"
            render={({ field }) => (
              <label className="flex items-center gap-3 rounded-md border border-border p-3">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
                <span className="text-sm">Controla lote</span>
              </label>
            )}
          />
          <Controller
            control={control}
            name="tracksExpiry"
            render={({ field }) => (
              <label className="flex items-center gap-3 rounded-md border border-border p-3">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
                <span className="text-sm">Controla vencimiento</span>
              </label>
            )}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Stock mínimo" htmlFor="minStock" error={errors.minStock?.message}>
            <Input id="minStock" type="number" step="0.01" min={0} {...register('minStock')} />
          </FormField>
          <FormField label="Stock máximo" htmlFor="maxStock" error={errors.maxStock?.message}>
            <Input id="maxStock" type="number" step="0.01" min={0} {...register('maxStock')} aria-invalid={!!errors.maxStock} />
          </FormField>
          <FormField label="Punto de reorden" htmlFor="reorderPoint" error={errors.reorderPoint?.message}>
            <Input id="reorderPoint" type="number" step="0.01" min={0} {...register('reorderPoint')} />
          </FormField>
        </div>
      </section>

      {/* Costos y dimensiones */}
      <section className="space-y-4 border-t border-border pt-5">
        <h3 className="text-sm font-semibold text-muted-foreground">Costos y dimensiones</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Costo (referencial)" htmlFor="lastCost" error={errors.lastCost?.message} hint="El costo promedio se recalcula con las recepciones (Fase 4).">
            <Input id="lastCost" type="number" step="0.01" min={0} {...register('lastCost')} />
          </FormField>
          <FormField label="Precio de referencia" htmlFor="referencePrice" error={errors.referencePrice?.message}>
            <Input id="referencePrice" type="number" step="0.01" min={0} {...register('referencePrice')} />
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Peso" htmlFor="weight" error={errors.weight?.message}>
            <Input id="weight" type="number" step="0.01" min={0} {...register('weight')} />
          </FormField>
          <FormField label="Volumen" htmlFor="volume" error={errors.volume?.message}>
            <Input id="volume" type="number" step="0.01" min={0} {...register('volume')} />
          </FormField>
        </div>
        {initial && (
          <div className="rounded-md bg-muted/50 p-3 text-sm text-muted-foreground">
            <Label className="text-muted-foreground">Costo promedio actual</Label>
            <p className="font-mono">{initial.averageCost.toFixed(2)}</p>
          </div>
        )}
      </section>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={submitting}>
          {initial ? 'Guardar cambios' : 'Crear producto'}
        </Button>
      </div>
    </form>
  );
}
