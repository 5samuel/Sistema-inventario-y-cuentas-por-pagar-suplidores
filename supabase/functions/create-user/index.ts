import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(
  body: Record<string, unknown>,
  status = 200,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return response({ error: "Método no permitido." }, 405);
  }

  try {
    // =====================================================
    // 1. VALIDAR LA CONFIGURACIÓN DE SUPABASE
    // =====================================================

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY",
    );

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      console.error(
        "Falta configuración de Supabase en create-user.",
      );

      return response({
        error: "La función no está configurada correctamente.",
      }, 500);
    }

    // =====================================================
    // 2. VALIDAR LA SESIÓN DEL USUARIO QUE HACE LA PETICIÓN
    // =====================================================

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return response({
        error: "Debes iniciar sesión para crear usuarios.",
      }, 401);
    }

    const callerClient = createClient(
      supabaseUrl,
      anonKey,
      {
        global: {
          headers: {
            Authorization: authorization,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    const {
      data: authData,
      error: authError,
    } = await callerClient.auth.getUser();

    const caller = authData.user;

    if (authError || !caller) {
      return response({
        error: "La sesión no es válida o ha expirado.",
      }, 401);
    }

    // Cliente privilegiado. Solo se utiliza dentro de esta función.
    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );

    // =====================================================
    // 3. VALIDAR LOS PERMISOS
    // =====================================================

    const [
      { data: isAdmin, error: adminCheckError },
      { data: canManage, error: permissionError },
    ] = await Promise.all([
      callerClient.rpc("is_admin"),
      callerClient.rpc("has_permission", {
        permission_code: "users.manage",
      }),
    ]);

    if (adminCheckError || permissionError) {
      console.error(
        "Error al comprobar los permisos del solicitante.",
      );

      return response({
        error: "No se pudieron verificar tus permisos.",
      }, 500);
    }

    if (isAdmin !== true && canManage !== true) {
      return response({
        error: "No tienes permiso para crear usuarios.",
      }, 403);
    }

    // =====================================================
    // 4. LEER Y VALIDAR LOS DATOS DEL FORMULARIO
    // =====================================================

    let payload: {
      fullName?: unknown;
      email?: unknown;
      roleCode?: unknown;
    };

    try {
      payload = await req.json();
    } catch {
      return response({
        error: "El cuerpo de la solicitud no es válido.",
      }, 400);
    }

    const fullName =
      typeof payload.fullName === "string"
        ? payload.fullName.trim()
        : "";

    const email =
      typeof payload.email === "string"
        ? payload.email.trim().toLowerCase()
        : "";

    const roleCode =
      typeof payload.roleCode === "string"
        ? payload.roleCode.trim()
        : "";

    if (
      fullName.length < 2 ||
      fullName.length > 120
    ) {
      return response({
        error: "El nombre debe tener entre 2 y 120 caracteres.",
      }, 400);
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return response({
        error: "Introduce un correo electrónico válido.",
      }, 400);
    }

    const allowedRoles = [
      "admin",
      "compras",
      "recepcion",
      "despacho",
      "cxp",
      "consulta",
    ];

    if (!allowedRoles.includes(roleCode)) {
      return response({
        error: "El rol seleccionado no es válido.",
      }, 400);
    }

    // Solo un usuario reconocido como administrador
    // puede asignar el rol admin.
    if (roleCode === "admin" && isAdmin !== true) {
      return response({
        error:
          "Solo un administrador puede asignar el rol Administrador.",
      }, 403);
    }

    // =====================================================
    // 5. OBTENER EL PERFIL Y LA EMPRESA DEL SOLICITANTE
    // =====================================================

    const {
      data: callerProfile,
      error: profileError,
    } = await adminClient
      .from("profiles")
      .select("id, company_id, status")
      .eq("id", caller.id)
      .single();

    if (
      profileError ||
      !callerProfile ||
      !callerProfile.company_id ||
      callerProfile.status !== "active"
    ) {
      return response({
        error:
          "Tu perfil no está activo o no tiene una empresa asignada.",
      }, 403);
    }

    // =====================================================
    // 6. BUSCAR EL ROL CORRECTO
    // =====================================================

    // Primero se busca el rol perteneciente a la empresa.
    const {
      data: companyRole,
      error: companyRoleError,
    } = await adminClient
      .from("roles")
      .select("id, company_id, code")
      .eq("code", roleCode)
      .eq("company_id", callerProfile.company_id)
      .maybeSingle();

    if (companyRoleError) {
      console.error(
        "Error al buscar el rol de la empresa:",
        companyRoleError.message,
      );

      return response({
        error: "No se pudo verificar el rol seleccionado.",
      }, 500);
    }

    let role = companyRole;

    // Si no existe un rol específico, se busca el global.
    if (!role) {
      const {
        data: globalRole,
        error: globalRoleError,
      } = await adminClient
        .from("roles")
        .select("id, company_id, code")
        .eq("code", roleCode)
        .is("company_id", null)
        .maybeSingle();

      if (globalRoleError) {
        console.error(
          "Error al buscar el rol global:",
          globalRoleError.message,
        );

        return response({
          error: "No se pudo verificar el rol seleccionado.",
        }, 500);
      }

      role = globalRole;
    }

    if (!role) {
      return response({
        error:
          "No se encontró el rol seleccionado para tu empresa.",
      }, 400);
    }

    // =====================================================
    // 7. ENVIAR LA INVITACIÓN
    // =====================================================

    const appSiteUrl = Deno.env.get("APP_SITE_URL");

    const redirectTo = appSiteUrl
      ? appSiteUrl.replace(/\/$/, "")
      : undefined;

    const {
      data: invitation,
      error: invitationError,
    } = await adminClient.auth.admin.inviteUserByEmail(
      email,
      {
        data: {
          full_name: fullName,
        },
        ...(redirectTo ? { redirectTo } : {}),
      },
    );

    if (invitationError || !invitation.user) {
      console.error(
        "No se pudo enviar la invitación:",
        invitationError?.message,
      );

      return response({
        error:
          "No se pudo crear la invitación. Comprueba el correo y si la cuenta ya existe.",
      }, 400);
    }

    const newUserId = invitation.user.id;

    // =====================================================
    // 8. COMPLETAR EL PERFIL
    // =====================================================

    // El trigger de auth.users debe crear previamente
    // el perfil correspondiente.
    const {
      data: updatedProfile,
      error: updateProfileError,
    } = await adminClient
      .from("profiles")
      .update({
        full_name: fullName,
        email,
        company_id: callerProfile.company_id,
        status: "active",
      })
      .eq("id", newUserId)
      .select("id")
      .maybeSingle();

    if (
      updateProfileError ||
      !updatedProfile
    ) {
      console.error(
        "No se pudo completar el perfil:",
        updateProfileError?.message ??
          "No se encontró el perfil creado por el trigger.",
      );

      // Intentar revertir la creación de la cuenta.
      const { error: rollbackError } =
        await adminClient.auth.admin.deleteUser(newUserId);

      if (rollbackError) {
        console.error(
          "No se pudo eliminar la cuenta durante la reversión:",
          rollbackError.message,
        );
      }

      return response({
        error:
          "No se pudo completar el perfil del usuario. " +
          "Comprueba el estado de la cuenta antes de volver a intentarlo.",
      }, 500);
    }

    // =====================================================
    // 9. ASIGNAR EL ROL
    // =====================================================

    const {
      error: assignRoleError,
    } = await adminClient
      .from("user_roles")
      .insert({
        user_id: newUserId,
        role_id: role.id,
      });

    if (assignRoleError) {
      console.error(
        "No se pudo asignar el rol:",
        assignRoleError.message,
      );

      // Intentar revertir la creación de la cuenta.
      const { error: rollbackError } =
        await adminClient.auth.admin.deleteUser(newUserId);

      if (rollbackError) {
        console.error(
          "No se pudo eliminar la cuenta durante la reversión:",
          rollbackError.message,
        );
      }

      return response({
        error:
          "No se pudo asignar el rol al usuario. " +
          "Comprueba el estado de la cuenta antes de volver a intentarlo.",
      }, 500);
    }

    // =====================================================
    // 10. RESPUESTA EXITOSA
    // =====================================================

    return response({
      success: true,
      userId: newUserId,
      message: "Usuario invitado correctamente.",
      user: {
        id: newUserId,
        fullName,
        email,
        roleCode: role.code,
      },
    }, 201);
  } catch (error) {
    console.error(
      "Error inesperado en create-user:",
      error instanceof Error
        ? error.message
        : "Error desconocido",
    );

    return response({
      error: "Ocurrió un error inesperado al crear el usuario.",
    }, 500);
  }
});
