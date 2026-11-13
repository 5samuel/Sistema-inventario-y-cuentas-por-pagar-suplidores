import { useAuthStore } from './store';

/**
 * Hook de autorización del frontend. IMPORTANTE: esto controla la
 * *experiencia* (qué se muestra/habilita), no la seguridad real. La
 * autorización efectiva se aplica en PostgreSQL (RLS) y Edge Functions.
 * Nunca se confía solo en estas comprobaciones del cliente.
 */
export function usePermissions() {
  const session = useAuthStore((s) => s.session);
  const permissions = session?.permissions ?? [];
  const roles = session?.roles ?? [];

  const isAdmin = roles.includes('admin');

  const can = (permission: string): boolean =>
    isAdmin || permissions.includes(permission);

  const canAny = (required: string[]): boolean =>
    isAdmin || required.some((p) => permissions.includes(p));

  const canAll = (required: string[]): boolean =>
    isAdmin || required.every((p) => permissions.includes(p));

  const hasRole = (role: string): boolean => roles.includes(role);

  return { can, canAny, canAll, hasRole, isAdmin, permissions, roles };
}
