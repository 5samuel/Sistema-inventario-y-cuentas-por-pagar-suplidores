import { z } from 'zod';

/**
 * Validación estricta de variables de entorno del cliente.
 * Solo se exponen claves con prefijo VITE_. La service_role NUNCA
 * debe leerse aquí — vive únicamente en Edge Functions / servidor.
 */
const clientEnvSchema = z.object({
  VITE_APP_NAME: z.string().min(1).default('MotechicoFarms'),
  VITE_APP_ENV: z
    .enum(['development', 'staging', 'production'])
    .default('development'),
  VITE_SUPABASE_URL: z.string().url({
    message: 'VITE_SUPABASE_URL debe ser una URL válida de Supabase.',
  }),
  VITE_SUPABASE_ANON_KEY: z
    .string()
    .min(1, 'VITE_SUPABASE_ANON_KEY es obligatoria.'),
  VITE_SENTRY_DSN: z.string().optional().default(''),
});

const parsed = clientEnvSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    .join('\n');
  throw new Error(
    `Configuración de entorno inválida. Revisa tu archivo .env:\n${issues}`,
  );
}

export const env = parsed.data;
