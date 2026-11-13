import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { catalogsService } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogsService.listCategories(),
  });
}

export function useBrands() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: () => catalogsService.listBrands(),
  });
}

export function useUnits() {
  return useQuery({
    queryKey: ['units'],
    queryFn: () => catalogsService.listUnits(),
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: { code: string; name: string; description?: string }) =>
      catalogsService.createCategory(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Categoría creada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useCreateBrand() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: { code: string; name: string }) =>
      catalogsService.createBrand(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['brands'] });
      toast.success('Marca creada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useCreateUnit() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: { code: string; name: string; abbreviation: string }) =>
      catalogsService.createUnit(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['units'] });
      toast.success('Unidad creada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
