import { useQuery } from '@tanstack/react-query';
import { statementService } from './service';

export function useStatement(supplierId: string | null) {
  return useQuery({
    queryKey: ['statement', supplierId],
    queryFn: () => statementService.forSupplier(supplierId!),
    enabled: !!supplierId,
  });
}
