import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { goodsReceiptsService, type NewReceiptLine } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useGoodsReceipts(status?: string) {
  return useQuery({
    queryKey: ['goods-receipts', status ?? 'all'],
    queryFn: () => goodsReceiptsService.list(status),
  });
}

export function useCreateReceipt() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: {
      orderId: string;
      warehouseId: string;
      supplierInvoice: string;
      notes: string;
      lines: NewReceiptLine[];
    }) => goodsReceiptsService.createAndConfirm(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['goods-receipts'] });
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Recepción confirmada. Inventario actualizado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
