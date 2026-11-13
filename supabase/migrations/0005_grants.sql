-- ============================================================================
-- MotechicoFarms — Migración 0005: Privilegios de tabla (GRANTs)
-- RLS filtra filas, pero PostgreSQL exige además privilegios de tabla.
-- En Supabase gestionado estos GRANTs suelen existir; se declaran de forma
-- explícita para que el esquema sea reproducible en cualquier entorno
-- (self-hosted, CI, contenedor local) sin sorpresas.
-- ============================================================================

-- Acceso al esquema.
grant usage on schema public to authenticated, anon;

-- Lectura/escritura sobre las tablas de la capa de seguridad.
-- La restricción efectiva la imponen las políticas RLS ya definidas.
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Solo lectura para usuarios no autenticados (no se usa en la práctica,
-- pero deja el esquema explícito). Las políticas RLS no conceden filas a anon.
grant select on public.permissions to anon;

-- Secuencias (por si alguna tabla futura usa serial/identity).
grant usage, select on all sequences in schema public to authenticated;

-- Que las tablas y secuencias creadas más adelante hereden estos privilegios.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
