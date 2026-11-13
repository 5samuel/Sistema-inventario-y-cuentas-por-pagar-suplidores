import { useQuery } from '@tanstack/react-query';
import { auditService, type AuditFilters } from './service';

export function useAuditLogs(filters: AuditFilters) {
  return useQuery({
    queryKey: ['audit', filters],
    queryFn: () => auditService.list(filters),
    placeholderData: (prev) => prev,
  });
}
