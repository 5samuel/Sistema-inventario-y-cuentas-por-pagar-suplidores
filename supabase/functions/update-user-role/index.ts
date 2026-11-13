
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
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return response(
      { error: "Método no permitido." },
      405,
    );
  }

  try {
    // 1. Validar la configuración de Supabase.
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !anonKey) {
      console.error("Falta configuración de Supabase.");

      return response(
        {
          error: "La función no está configurada correctamente.",
        },
        500,
      );
    }

    // 2. Validar la sesión del usuario que realiza la petición.
    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return response(
        { error: "Debes iniciar sesión para cambiar roles." },
        401,
      );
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

    if (authError || !authData.user) {
      return response(
        { error: "La sesión no es válida o ha expirado." },
        401,
      );
    }

    // 3. Leer y validar los datos recibidos.
    let payload: {
      userId?: unknown;
      roleCode?: unknown;
    };

    try {
      payload = await req.json();
    } catch {
      return response(
        { error: "El cuerpo de la solicitud no es válido." },
        400,
      );
    }

    const userId =
      typeof payload.userId === "string"
        ? payload.userId.trim()
        : "";

    const roleCode =
      typeof payload.roleCode === "string"
        ? payload.roleCode.trim()
        : "";

    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(userId)) {
      return response(
        { error: "El identificador del usuario no es válido." },
        400,
      );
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
      return response(
        { error: "El rol seleccionado no es válido." },
        400,
      );
    }

    // 4. Llamar a SQL con la sesión del usuario autenticado.
    // Así, auth.uid() puede identificar al usuario que realiza
    // la operación y validar sus permisos.
    const {
      data,
      error,
    } = await callerClient.rpc("admin_update_user_role", {
      p_user_id: userId,
      p_role_code: roleCode,
    });

    if (error) {
      console.error(
        "Error al cambiar el rol:",
        error.message,
      );

      const message = error.message || "";

      if (
        message.includes("Debes iniciar sesión") ||
        message.includes("No tienes permiso") ||
        message.includes("Solo un administrador") ||
        message.includes("No puedes cambiar tu propio rol") ||
        message.includes("Tu perfil no está activo")
      ) {
        return response({ error: message }, 403);
      }

      if (
        message.includes("no existe en tu empresa") ||
        message.includes("No se encontró el rol") ||
        message.includes("no es válido")
      ) {
        return response({ error: message }, 400);
      }

      return response(
        { error: "No se pudo actualizar el rol del usuario." },
        500,
      );
    }

    if (!data || data.success !== true) {
      return response(
        { error: "No se pudo confirmar el cambio de rol." },
        500,
      );
    }

    return response({
      success: true,
      userId: data.userId,
      roleCode: data.roleCode,
      message: data.message,
    });
  } catch (error) {
    console.error(
      "Error inesperado en update-user-role:",
      error instanceof Error
        ? error.message
        : "Error desconocido",
    );

    return response(
      {
        error: "Ocurrió un error inesperado al cambiar el rol.",
      },
      500,
    );
  }
});
