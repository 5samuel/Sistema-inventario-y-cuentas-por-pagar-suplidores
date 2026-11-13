import { useQuery } from '@tanstack/react-query';
import { deliveryNotesService } from './service';

export function useDeliveryNotes() {
  return useQuery({ queryKey: ['delivery-notes'], queryFn: () => deliveryNotesService.list() });
}
