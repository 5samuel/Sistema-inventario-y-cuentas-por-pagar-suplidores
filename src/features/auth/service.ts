import { supabase } from '@/lib/supabase';
import type { AuthProfile, SessionContext } from './types';
import type { LoginInput } from './schemas';

/**
 * Capa de servicio de autenticación. Encapsula todas las llamadas a
 * Supabase Auth y la carga del contexto de sesión (perfil, roles,
 * permisos y almacenes). Los componentes nunca llaman a supabase.auth
 * directamente; pasan por aquí.
 */
export const authService = {
  async signIn({ email, password }: LoginInput) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async requestPasswordReset(email: string) {
    const redirectTo = `${window.location.origin}/restablecer-contrasena`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) throw error;
  },

  async updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
  },

  /**
   * Carga el contexto de sesión completo. El perfil, roles, permisos y
   * almacenes se resuelven contra la BD respetando RLS. Si el perfil está
   * bloqueado o inactivo se rechaza el acceso incluso con token válido.
   */
  async loadSessionContext(): Promise<SessionContext | null> {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    interface ProfileRow {
      id: string;
      company_id: string | null;
      full_name: string;
      email: string;
      avatar_url: string | null;
      status: AuthProfile['status'];
    }

    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('id, company_id, full_name, email, avatar_url, status')
      .eq('id', user.id)
      .single<ProfileRow>();

    if (profileError) throw profileError;
    if (!profileRow) return null;

    const profile: AuthProfile = {
      id: profileRow.id,
      companyId: profileRow.company_id,
      fullName: profileRow.full_name,
      email: profileRow.email,
      avatarUrl: profileRow.avatar_url,
      status: profileRow.status,
    };

    if (profile.status !== 'active') {
      await supabase.auth.signOut();
      throw new Error(
        'Tu cuenta no está activa. Contacta al administrador del sistema.',
      );
    }

    // Permisos efectivos calculados en la BD (función SECURITY DEFINER).
    const { data: permRows, error: permError } = await supabase.rpc(
      'current_user_permissions',
    );
    if (permError) throw permError;
    const permissions = ((permRows ?? []) as Array<{ permission_code: string }>).map(
      (r) => r.permission_code,
    );

    // Roles y almacenes asignados.
    const [{ data: roleRows }, { data: warehouseRows }] = await Promise.all([
      supabase
        .from('user_roles')
        .select('roles(code)')
        .eq('user_id', user.id)
        .returns<Array<{ roles: { code: string } | null }>>(),
      supabase
        .from('user_warehouses')
        .select('warehouse_id')
        .eq('user_id', user.id)
        .returns<Array<{ warehouse_id: string }>>(),
    ]);

    const roles = (roleRows ?? [])
      .map((r) => r.roles?.code)
      .filter((c): c is string => Boolean(c));

    const warehouseIds = (warehouseRows ?? []).map((w) => w.warehouse_id);

    return { authUser: user, profile, roles, permissions, warehouseIds };
  },
};
