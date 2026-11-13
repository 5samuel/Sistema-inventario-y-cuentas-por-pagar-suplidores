import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { purchaseOrdersService, type NewPOLine } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function usePurchaseOrders(status?: string) {
  return useQuery({
    queryKey: ['purchase-orders', status ?? 'all'],
    queryFn: () => purchaseOrdersService.list(status),
  });
}

export function usePOLines(orderId: string | null) {
  return useQuery({
    queryKey: ['purchase-orders', 'lines', orderId],
    queryFn: () => purchaseOrdersService.getLines(orderId!),
    enabled: !!orderId,
  });
}

export function useCreatePurchaseOrder() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: {
      supplierId: string;
      warehouseId: string;
      currency: string;
      expectedDate: string | null;
      notes: string;
      lines: NewPOLine[];
    }) => purchaseOrdersService.create(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Orden de compra creada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useApprovePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => purchaseOrdersService.approve(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Orden aprobada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
