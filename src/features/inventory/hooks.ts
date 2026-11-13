import { useQuery } from '@tanstack/react-query';
import { inventoryService, type InventoryFilters } from './service';

export function useInventoryBalances(filters: InventoryFilters) {
  return useQuery({
    queryKey: ['inventory', 'balances', filters],
    queryFn: () => inventoryService.listBalances(filters),
    placeholderData: (prev) => prev,
  });
}

export function useKardex(productId: string | null, warehouseId?: string) {
  return useQuery({
    queryKey: ['inventory', 'kardex', productId, warehouseId],
    queryFn: () => inventoryService.getKardex(productId!, warehouseId),
    enabled: !!productId,
  });
}
