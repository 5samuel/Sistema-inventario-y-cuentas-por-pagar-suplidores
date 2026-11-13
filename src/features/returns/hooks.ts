import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { returnsService, type NewReturnLine } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useReturns() {
  return useQuery({ queryKey: ['returns'], queryFn: () => returnsService.list() });
}

export function useCreateReturn() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: {
      dispatchId: string;
      warehouseId: string;
      reason: string;
      lines: NewReturnLine[];
    }) => returnsService.createAndProcess(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['returns'] });
      qc.invalidateQueries({ queryKey: ['dispatch-orders'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Devolución procesada. Stock reingresado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
