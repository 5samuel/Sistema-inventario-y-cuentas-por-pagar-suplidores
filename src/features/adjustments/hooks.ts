import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { adjustmentsService, type NewAdjustmentLine } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';
import type { AdjustmentType } from '@/types/database';

export function useAdjustments(status?: string) {
  return useQuery({
    queryKey: ['adjustments', status ?? 'all'],
    queryFn: () => adjustmentsService.list(status),
  });
}

export function useCreateAdjustment() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: {
      warehouseId: string;
      adjustmentType: AdjustmentType;
      reason: string;
      lines: NewAdjustmentLine[];
    }) => adjustmentsService.create(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adjustments'] });
      toast.success('Ajuste creado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useApplyAdjustment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adjustmentsService.apply(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['adjustments'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Ajuste aplicado al inventario.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
