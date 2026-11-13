
import { supabase } from '@/lib/supabase';
import type { UserStatus } from '@/features/auth/types';

export interface UserListItem {
  id: string;
  fullName: string;
  email: string;
  status: UserStatus;
  roles: string[];
  createdAt: string;
}

export interface CreateUserInput {
  fullName: string;
  email: string;
  roleCode: string;
}

export interface UpdateUserRoleInput {
  userId: string;
  roleCode: string;
}

/** Estructura posible de un error devuelto por la Edge Function. */
interface EdgeFunctionErrorResponse {
  error?: string;
  message?: string;
}

/**
 * Extrae un mensaje de error de una respuesta de Supabase.
 */
async function getEdgeFunctionErrorMessage(
  error: { message: string; context?: unknown },
  fallback: string
): Promise<string> {
  const context = error.context;

  if (context instanceof Response) {
    try {
      const body = (await context.clone().json()) as
        | EdgeFunctionErrorResponse
        | null;

      const message = body?.error || body?.message;

      if (message) {
        return message;
      }
    } catch {
      // La respuesta no contiene JSON válido.
    }
  }

  return error.message || fallback;
}

/** Servicios relacionados con la administración de usuarios. */
export const usersService = {
  /**
   * Obtiene los usuarios registrados y sus roles.
   */
  async list(): Promise<UserListItem[]> {
    interface Row {
      id: string;
      full_name: string;
      email: string;
      status: UserStatus;
      created_at: string;
      user_roles:
        | Array<{
            roles: { name: string } | null;
          }>
        | null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, full_name, email, status, created_at, user_roles(roles(name))'
      )
      .order('full_name', { ascending: true })
      .returns<Row[]>();

    if (error) {
      throw new Error(
        `No se pudieron cargar los usuarios: ${error.message}`
      );
    }

    return (data ?? []).map((row) => ({
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      status: row.status,
      createdAt: row.created_at,
      roles: (row.user_roles ?? [])
        .map((userRole) => userRole.roles?.name)
        .filter((name): name is string => Boolean(name)),
    }));
  },

  /**
   * Crea un usuario mediante la Edge Function segura create-user.
   */
  async create(input: CreateUserInput): Promise<void> {
    // 1. Validar y normalizar los datos.
    const fullName = input.fullName?.trim();
    const email = input.email?.trim().toLowerCase();
    const roleCode = input.roleCode?.trim();

    if (!fullName || fullName.length < 2) {
      throw new Error(
        'El nombre debe tener al menos 2 caracteres.'
      );
    }

    if (fullName.length > 120) {
      throw new Error(
        'El nombre no puede superar los 120 caracteres.'
      );
    }

    if (!email) {
      throw new Error(
        'Debes introducir un correo electrónico.'
      );
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new Error(
        'Introduce un correo electrónico válido.'
      );
    }

    if (!roleCode) {
      throw new Error(
        'Debes seleccionar un rol para el usuario.'
      );
    }

    // 2. Invocar la Edge Function.
    const { data, error } = await supabase.functions.invoke<{
      success?: boolean;
      message?: string;
      error?: string;
      user?: {
        id: string;
        fullName: string;
        email: string;
        roleCode: string;
      };
    }>('create-user', {
      body: {
        fullName,
        email,
        roleCode,
      },
    });

    // 3. Manejar errores de comunicación o de la Edge Function.
    if (error) {
      const message = await getEdgeFunctionErrorMessage(
        error,
        'No se pudo establecer comunicación con Supabase.'
      );

      throw new Error(message);
    }

    // 4. Comprobar posibles errores devueltos en el cuerpo.
    if (data?.error) {
      throw new Error(data.error);
    }

    // 5. Confirmar que la operación fue reconocida como exitosa.
    if (data?.success !== true) {
      throw new Error(
        data?.message ||
          'La función no confirmó la creación del usuario.'
      );
    }
  },

  /**
   * Cambia el rol de un usuario mediante la Edge Function
   * update-user-role.
   */
  async updateRole(
    input: UpdateUserRoleInput
  ): Promise<void> {
    // 1. Validar y normalizar los datos.
    const userId = input.userId?.trim();
    const roleCode = input.roleCode?.trim();

    if (!userId) {
      throw new Error(
        'Debes seleccionar un usuario.'
      );
    }

    if (!roleCode) {
      throw new Error(
        'Debes seleccionar un rol.'
      );
    }

    // 2. Invocar la Edge Function.
    const { data, error } = await supabase.functions.invoke<{
      success?: boolean;
      message?: string;
      error?: string;
    }>('update-user-role', {
      body: {
        userId,
        roleCode,
      },
    });

    // 3. Manejar errores de comunicación o de la Edge Function.
    if (error) {
      const message = await getEdgeFunctionErrorMessage(
        error,
        'No se pudo establecer comunicación con Supabase.'
      );

      throw new Error(message);
    }

    // 4. Comprobar posibles errores devueltos en el cuerpo.
    if (data?.error) {
      throw new Error(data.error);
    }

    // 5. Confirmar que el cambio fue exitoso.
    if (data?.success !== true) {
      throw new Error(
        data?.message ||
          'La función no confirmó el cambio de rol.'
      );
    }
  },
};
