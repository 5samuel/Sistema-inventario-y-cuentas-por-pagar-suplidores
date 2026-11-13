import type { PostgrestError } from '@supabase/supabase-js';

/**
 * Traduce errores de PostgREST/PostgreSQL a mensajes claros para el usuario,
 * sin exponer detalles técnicos (SQL, constraints internos).
 */
export function toUserMessage(error: unknown): string {
  const pgError = error as Partial<PostgrestError>;

  // Violación de restricción única (código 23505).
  if (pgError?.code === '23505') {
    return 'Ya existe un registro con esos datos. Verifica los campos únicos (código, RNC, etc.).';
  }
  // Violación de llave foránea (23503).
  if (pgError?.code === '23503') {
    return 'No se puede completar la operación porque el registro está relacionado con otros datos.';
  }
  // Violación de check constraint (23514).
  if (pgError?.code === '23514') {
    return 'Alguno de los valores no cumple las reglas de validación.';
  }
  // Fila no encontrada / sin permiso por RLS.
  if (pgError?.code === 'PGRST116') {
    return 'No se encontró el registro o no tienes permiso para acceder a él.';
  }

  if (error instanceof Error && error.message) return error.message;
  return 'Ocurrió un error inesperado. Intenta nuevamente.';
}
