import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { purchaseRequestsService, type NewRequestLine } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';
import type { PurchaseRequestStatus, RequestPriority } from '@/types/database';

export function usePurchaseRequests(status?: string) {
  return useQuery({
    queryKey: ['purchase-requests', status ?? 'all'],
    queryFn: () => purchaseRequestsService.list(status),
  });
}

export function useCreateRequest() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: {
      priority: RequestPriority;
      requiredDate: string | null;
      requestingArea: string;
      justification: string;
      lines: NewRequestLine[];
    }) => purchaseRequestsService.create(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] });
      toast.success('Solicitud creada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useSetRequestStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PurchaseRequestStatus }) =>
      purchaseRequestsService.setStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] });
      toast.success('Solicitud actualizada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useConvertToOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      supplierId,
      warehouseId,
    }: {
      requestId: string;
      supplierId: string;
      warehouseId: string;
    }) => purchaseRequestsService.convertToOrder(requestId, supplierId, warehouseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-requests'] });
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      toast.success('Solicitud convertida en orden de compra.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
