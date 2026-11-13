import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supplierInvoicesService } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useSupplierInvoices(filters: { status?: string; supplierId?: string } = {}) {
  return useQuery({
    queryKey: ['supplier-invoices', filters],
    queryFn: () => supplierInvoicesService.list(filters),
  });
}

export function usePendingInvoices(supplierId: string | null) {
  return useQuery({
    queryKey: ['supplier-invoices', 'pending', supplierId],
    queryFn: () => supplierInvoicesService.pendingBySupplier(supplierId!),
    enabled: !!supplierId,
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: Parameters<typeof supplierInvoicesService.create>[0]) =>
      supplierInvoicesService.create(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['supplier-invoices'] });
      toast.success('Factura registrada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
