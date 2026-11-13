import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supplierSchema, type SupplierInput } from './schemas';
import type { Supplier } from './types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FormField } from '@/components/forms/form-field';

interface SupplierFormProps {
  initial?: Supplier;
  onSubmit: (input: SupplierInput) => void;
  onCancel: () => void;
  submitting: boolean;
}

const ID_TYPES = [
  { value: 'rnc', label: 'RNC' },
  { value: 'cedula', label: 'Cédula' },
  { value: 'passport', label: 'Pasaporte' },
  { value: 'other', label: 'Otro' },
];

const STATUSES = [
  { value: 'active', label: 'Activo' },
  { value: 'suspended', label: 'Suspendido' },
  { value: 'inactive', label: 'Inactivo' },
];

export function SupplierForm({
  initial,
  onSubmit,
  onCancel,
  submitting,
}: SupplierFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SupplierInput>({
    resolver: zodResolver(supplierSchema),
    defaultValues: initial
      ? {
          idType: initial.idType,
          taxId: initial.taxId ?? '',
          legalName: initial.legalName,
          commercialName: initial.commercialName ?? '',
          address: initial.address ?? '',
          phone: initial.phone ?? '',
          email: initial.email ?? '',
          mainContact: initial.mainContact ?? '',
          paymentTerms: initial.paymentTerms ?? '',
          creditDays: initial.creditDays,
          currency: initial.currency,
          bankAccount: initial.bankAccount ?? '',
          status: initial.status,
          notes: initial.notes ?? '',
        }
      : {
          idType: 'rnc',
          taxId: '',
          legalName: '',
          commercialName: '',
          address: '',
          phone: '',
          email: '',
          mainContact: '',
          paymentTerms: '',
          creditDays: 0,
          currency: 'DOP',
          bankAccount: '',
          status: 'active',
          notes: '',
        },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tipo de identificación" htmlFor="idType" error={errors.idType?.message}>
          <Select id="idType" options={ID_TYPES} {...register('idType')} />
        </FormField>
        <FormField label="RNC / Cédula" htmlFor="taxId" error={errors.taxId?.message}>
          <Input id="taxId" {...register('taxId')} placeholder="000000000" />
        </FormField>
      </div>

      <FormField label="Razón social" htmlFor="legalName" error={errors.legalName?.message} required>
        <Input id="legalName" {...register('legalName')} aria-invalid={!!errors.legalName} />
      </FormField>

      <FormField label="Nombre comercial" htmlFor="commercialName" error={errors.commercialName?.message}>
        <Input id="commercialName" {...register('commercialName')} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Teléfono" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" {...register('phone')} placeholder="809-000-0000" />
        </FormField>
        <FormField label="Correo" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" {...register('email')} aria-invalid={!!errors.email} />
        </FormField>
      </div>

      <FormField label="Dirección" htmlFor="address" error={errors.address?.message}>
        <Input id="address" {...register('address')} />
      </FormField>

      <FormField label="Contacto principal" htmlFor="mainContact" error={errors.mainContact?.message}>
        <Input id="mainContact" {...register('mainContact')} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-3">
        <FormField label="Condición de pago" htmlFor="paymentTerms" error={errors.paymentTerms?.message}>
          <Input id="paymentTerms" {...register('paymentTerms')} placeholder="Crédito 30 días" />
        </FormField>
        <FormField label="Días de crédito" htmlFor="creditDays" error={errors.creditDays?.message}>
          <Input id="creditDays" type="number" min={0} {...register('creditDays')} aria-invalid={!!errors.creditDays} />
        </FormField>
        <FormField label="Moneda" htmlFor="currency" error={errors.currency?.message} required>
          <Input id="currency" {...register('currency')} placeholder="DOP" aria-invalid={!!errors.currency} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Cuenta bancaria" htmlFor="bankAccount" error={errors.bankAccount?.message}>
          <Input id="bankAccount" {...register('bankAccount')} />
        </FormField>
        <FormField label="Estado" htmlFor="status" error={errors.status?.message} required>
          <Select id="status" options={STATUSES} {...register('status')} />
        </FormField>
      </div>

      <FormField label="Observaciones" htmlFor="notes" error={errors.notes?.message}>
        <Textarea id="notes" {...register('notes')} rows={3} />
      </FormField>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={submitting}>
          {initial ? 'Guardar cambios' : 'Crear suplidor'}
        </Button>
      </div>
    </form>
  );
}
