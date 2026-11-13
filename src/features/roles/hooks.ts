import { useQuery } from '@tanstack/react-query';
import { rolesService } from './service';

export function useRoles() {
  return useQuery({
    queryKey: ['roles', 'list'],
    queryFn: () => rolesService.list(),
  });
}

export function usePermissionsCatalog() {
  return useQuery({
    queryKey: ['permissions', 'catalog'],
    queryFn: () => rolesService.listPermissions(),
  });
}
