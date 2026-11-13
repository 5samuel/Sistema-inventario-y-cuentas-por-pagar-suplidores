import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { stockCountsService } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useStockCounts() {
  return useQuery({ queryKey: ['stock-counts'], queryFn: () => stockCountsService.list() });
}

export function useCountLines(countId: string | null) {
  return useQuery({
    queryKey: ['stock-counts', 'lines', countId],
    queryFn: () => stockCountsService.getLines(countId!),
    enabled: !!countId,
  });
}

export function useCreateStockCount() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (warehouseId: string) => stockCountsService.create(warehouseId, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stock-counts'] });
      toast.success('Conteo creado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useStartCount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => stockCountsService.start(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stock-counts'] });
      toast.success('Conteo iniciado. Stock teórico congelado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useSaveCounted() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ lineId, qty }: { lineId: string; qty: number }) =>
      stockCountsService.saveCounted(lineId, qty),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['stock-counts', 'lines'] });
      void v;
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useFinishCount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => stockCountsService.finish(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stock-counts'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Conteo finalizado. Diferencias ajustadas.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
