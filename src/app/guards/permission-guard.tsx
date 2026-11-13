import { Navigate, Outlet } from 'react-router-dom';
import { usePermissions } from '@/features/auth/permissions';

interface PermissionGuardProps {
  /** Permisos requeridos; basta con tener alguno (canAny). */
  anyOf: string[];
}

/**
 * Control de acceso a nivel de ruta. Recordatorio: esto es UX, no
 * seguridad. La barrera real está en RLS y Edge Functions.
 */
export function PermissionGuard({ anyOf }: PermissionGuardProps) {
  const { canAny } = usePermissions();
  if (!canAny(anyOf)) return <Navigate to="/sin-acceso" replace />;
  return <Outlet />;
}
