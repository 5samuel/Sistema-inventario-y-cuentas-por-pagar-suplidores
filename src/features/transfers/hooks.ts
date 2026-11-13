import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { transfersService, type NewTransferLine } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useTransfers(status?: string) {
  return useQuery({
    queryKey: ['transfers', status ?? 'all'],
    queryFn: () => transfersService.list(status),
  });
}

export function useTransferLines(transferId: string | null) {
  return useQuery({
    queryKey: ['transfers', 'lines', transferId],
    queryFn: () => transfersService.getLines(transferId!),
    enabled: !!transferId,
  });
}

export function useCreateTransfer() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: {
      sourceWarehouseId: string;
      destWarehouseId: string;
      notes: string;
      lines: NewTransferLine[];
    }) => transfersService.create(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transfers'] });
      toast.success('Transferencia creada.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useShipTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transfersService.ship(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transfers'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Transferencia enviada. Stock descontado del origen.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useReceiveTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      lines,
    }: {
      id: string;
      lines: { line_id: string; qty: number }[];
    }) => transfersService.receive(id, lines),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['transfers'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Recepción registrada. Stock sumado al destino.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
