import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { warehousesService, type WarehouseInput } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useBranches() {
  return useQuery({
    queryKey: ['branches'],
    queryFn: () => warehousesService.listBranches(),
  });
}

export function useWarehouses() {
  return useQuery({
    queryKey: ['warehouses'],
    queryFn: () => warehousesService.list(),
  });
}

export function useCreateWarehouse() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: WarehouseInput) =>
      warehousesService.create(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success('Almacén creado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useUpdateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: WarehouseInput }) =>
      warehousesService.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success('Almacén actualizado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useDeleteWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => warehousesService.softDelete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success('Almacén eliminado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
