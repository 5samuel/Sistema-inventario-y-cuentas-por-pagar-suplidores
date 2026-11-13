import { createClient } from '@supabase/supabase-js';
import { env } from '@/config/env';
import type { Database } from '@/types/database';

/**
 * Cliente Supabase tipado. Usa exclusivamente la ANON KEY.
 * La sesión se persiste y el token se renueva automáticamente.
 * RLS es la última línea de defensa: toda tabla de negocio la exige.
 */
export const supabase = createClient<Database>(
  env.VITE_SUPABASE_URL,
  env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  },
);
