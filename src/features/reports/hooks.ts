import { useQuery } from '@tanstack/react-query';
import { reportsService } from './service';

export function useValuation(warehouseId?: string) {
  return useQuery({
    queryKey: ['reports', 'valuation', warehouseId ?? 'all'],
    queryFn: () => reportsService.valuation(warehouseId),
  });
}

export function useLowStock() {
  return useQuery({ queryKey: ['reports', 'low-stock'], queryFn: () => reportsService.lowStock() });
}

export function useTopProducts(days: number) {
  return useQuery({
    queryKey: ['reports', 'top-products', days],
    queryFn: () => reportsService.topProducts(days),
  });
}
