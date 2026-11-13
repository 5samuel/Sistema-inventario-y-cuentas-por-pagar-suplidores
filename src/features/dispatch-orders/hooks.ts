import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { dispatchOrdersService, type NewDispatchLine } from './service';
import { useCompanyId } from '@/hooks/use-company-id';
import { toUserMessage } from '@/lib/errors';

export function useDispatchOrders(status?: string) {
  return useQuery({
    queryKey: ['dispatch-orders', status ?? 'all'],
    queryFn: () => dispatchOrdersService.list(status),
  });
}

export function useDispatchLines(id: string | null) {
  return useQuery({
    queryKey: ['dispatch-orders', 'lines', id],
    queryFn: () => dispatchOrdersService.getLines(id!),
    enabled: !!id,
  });
}

export function useCreateDispatch() {
  const qc = useQueryClient();
  const companyId = useCompanyId();
  return useMutation({
    mutationFn: (input: {
      warehouseId: string;
      customerName: string;
      customerDocument: string;
      customerAddress: string;
      notes: string;
      lines: NewDispatchLine[];
    }) => dispatchOrdersService.create(input, companyId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dispatch-orders'] });
      toast.success('Pedido de despacho creado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useApproveDispatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dispatchOrdersService.approve(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dispatch-orders'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      toast.success('Pedido aprobado. Stock reservado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useConfirmDispatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      transport,
    }: {
      id: string;
      transport: { carrier: string; vehicle: string; driver: string };
    }) => dispatchOrdersService.dispatch(id, transport),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dispatch-orders'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['delivery-notes'] });
      toast.success('Despacho confirmado. Conduce generado y stock descontado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}

export function useMarkDelivered() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dispatchOrdersService.markDelivered(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dispatch-orders'] });
      toast.success('Pedido marcado como entregado.');
    },
    onError: (e) => toast.error(toUserMessage(e)),
  });
}
