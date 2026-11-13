import type { User } from '@supabase/supabase-js';

export type UserStatus = 'active' | 'inactive' | 'blocked';

/** Perfil de dominio del usuario autenticado, unido a su cuenta de Auth. */
export interface AuthProfile {
  id: string;
  companyId: string | null;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  status: UserStatus;
}

/** Contexto completo de sesión disponible en toda la app. */
export interface SessionContext {
  authUser: User;
  profile: AuthProfile;
  roles: string[];
  permissions: string[];
  warehouseIds: string[];
}
