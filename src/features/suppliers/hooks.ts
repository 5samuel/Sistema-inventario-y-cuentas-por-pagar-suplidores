import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { suppliersService, type SupplierFilters } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';
import type { SupplierInput } from './schemas';

export function useSuppliers(filters: SupplierFilters) {
  return useQuery({
    queryKey: ['suppliers', filters],
    queryFn: () => suppliersService.list(filters),
    placeholderData: (prev) => prev,
  });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: SupplierInput) =>
      suppliersService.create(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('Suplidor creado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: SupplierInput }) =>
      suppliersService.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('Suplidor actualizado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => suppliersService.softDelete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('Suplidor eliminado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
