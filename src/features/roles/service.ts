import { supabase } from '@/lib/supabase';

export interface RoleListItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissionCount: number;
}

export interface PermissionItem {
  id: string;
  code: string;
  module: string;
  description: string | null;
}

export const rolesService = {
  async list(): Promise<RoleListItem[]> {
    interface Row {
      id: string;
      code: string;
      name: string;
      description: string | null;
      is_system: boolean;
      role_permissions: Array<{ count: number }> | null;
    }

    const { data, error } = await supabase
      .from('roles')
      .select('id, code, name, description, is_system, role_permissions(count)')
      .order('name', { ascending: true })
      .returns<Row[]>();

    if (error) throw error;

    return (data ?? []).map((row) => {
      const rp = row.role_permissions ?? [];
      return {
        id: row.id,
        code: row.code,
        name: row.name,
        description: row.description,
        isSystem: row.is_system,
        permissionCount: rp[0]?.count ?? 0,
      };
    });
  },

  async listPermissions(): Promise<PermissionItem[]> {
    const { data, error } = await supabase
      .from('permissions')
      .select('id, code, module, description')
      .order('module', { ascending: true });

    if (error) throw error;
    return data ?? [];
  },
};
