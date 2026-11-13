import { useQuery } from '@tanstack/react-query';
import { dashboardService } from './service';

export function useDashboardKpis() {
  return useQuery({ queryKey: ['dashboard', 'kpis'], queryFn: () => dashboardService.kpis() });
}

export function usePurchasesByMonth() {
  return useQuery({
    queryKey: ['dashboard', 'purchases-by-month'],
    queryFn: () => dashboardService.purchasesByMonth(),
  });
}

export function useApAging() {
  return useQuery({ queryKey: ['dashboard', 'ap-aging'], queryFn: () => dashboardService.apAging() });
}
