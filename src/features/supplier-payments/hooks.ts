import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supplierPaymentsService } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useSupplierPayments(status?: string) {
  return useQuery({
    queryKey: ['supplier-payments', status ?? 'all'],
    queryFn: () => supplierPaymentsService.list(status),
  });
}

export function useCreatePayment() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: Parameters<typeof supplierPaymentsService.createAndApply>[0]) =>
      supplierPaymentsService.createAndApply(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['supplier-payments'] });
      qc.invalidateQueries({ queryKey: ['supplier-invoices'] });
      qc.invalidateQueries({ queryKey: ['statement'] });
      toast.success('Pago registrado y aplicado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
