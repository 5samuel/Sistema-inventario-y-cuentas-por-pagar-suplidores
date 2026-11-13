-- ============================================================================
-- MotechicoFarms — Migración 0009: Borrado lógico seguro
--
-- Contexto: en PostgreSQL, un UPDATE exige que la fila resultante (NEW)
-- siga satisfaciendo la política de SELECT. Como la política de lectura
-- filtra `deleted_at IS NULL`, marcar `deleted_at = now()` produce una fila
-- que ya no pasa el SELECT y el UPDATE es rechazado con error de RLS.
--
-- Solución: una función SECURITY DEFINER por entidad que valida empresa y
-- permiso explícitamente y aplica el borrado lógico sin chocar con la
-- política de lectura. El cliente llama a estas funciones vía RPC en lugar
-- de hacer un UPDATE directo de `deleted_at`.
-- ============================================================================

-- Valida que el llamante pertenezca a la empresa del registro y tenga el
-- permiso indicado; si procede, marca deleted_at. Lanza excepción clara si no.
create or replace function public.soft_delete_record(
  p_table text,
  p_id uuid,
  p_permission text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company uuid;
  v_row_company uuid;
  v_allowed_tables text[] := array[
    'products', 'suppliers', 'warehouses',
    'categories', 'brands', 'units_of_measure'
  ];
begin
  -- Lista blanca de tablas: evita inyección del nombre de tabla.
  if not (p_table = any(v_allowed_tables)) then
    raise exception 'Tabla no permitida para borrado lógico: %', p_table
      using errcode = '42501';
  end if;

  -- Permiso del llamante.
  if not public.has_permission(p_permission) then
    raise exception 'Sin permiso para eliminar en %', p_table
      using errcode = '42501';
  end if;

  v_company := public.current_company_id();

  -- Verifica que el registro pertenezca a la empresa del llamante.
  execute format('select company_id from public.%I where id = $1', p_table)
    into v_row_company using p_id;

  if v_row_company is null then
    raise exception 'Registro no encontrado' using errcode = 'P0002';
  end if;
  if v_row_company <> v_company then
    raise exception 'El registro pertenece a otra empresa'
      using errcode = '42501';
  end if;

  -- Aplica el borrado lógico (la función corre como definer: sin choque RLS).
  execute format(
    'update public.%I set deleted_at = now() where id = $1 and deleted_at is null',
    p_table
  ) using p_id;
end;
$$;

grant execute on function public.soft_delete_record(text, uuid, text) to authenticated;
