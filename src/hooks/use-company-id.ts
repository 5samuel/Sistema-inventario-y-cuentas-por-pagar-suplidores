import { useAuthStore } from '@/features/auth/store';

/**
 * company_id del usuario actual. Necesario para insertar registros en las
 * tablas de catálogo (RLS valida que coincida con current_company_id()).
 */
export function useCompanyId(): string {
  const companyId = useAuthStore((s) => s.session?.profile.companyId);
  if (!companyId) {
    throw new Error(
      'El usuario no tiene una empresa asignada. Contacta al administrador.',
    );
  }
  return companyId;
}
