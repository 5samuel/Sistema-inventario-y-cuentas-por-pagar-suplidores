-- ============================================================================
-- MotechicoFarms — Migración 0027: Auditoría automática (Fase 8)
--
-- Bitácora de cambios (audit_logs) alimentada por un trigger genérico que
-- captura INSERT/UPDATE/DELETE sobre las tablas clave del negocio. Guarda el
-- estado anterior y nuevo como JSONB, el usuario, la operación y la marca de
-- tiempo. Esto da trazabilidad sin modificar el código de aplicación.
-- ============================================================================

create table public.audit_logs (
  id            bigint generated always as identity primary key,
  company_id    uuid,
  table_name    text not null,
  record_id     uuid,
  operation     text not null,          -- INSERT | UPDATE | DELETE
  old_data      jsonb,
  new_data      jsonb,
  changed_fields text[],                -- columnas que cambiaron (solo UPDATE)
  performed_by  uuid,
  performed_at  timestamptz not null default now()
);
create index audit_logs_company_idx on public.audit_logs (company_id, performed_at desc);
create index audit_logs_record_idx on public.audit_logs (table_name, record_id);
create index audit_logs_user_idx on public.audit_logs (performed_by, performed_at desc);

-- ────────────────────────────────────────────────────────────────────────────
-- record_audit: trigger genérico. Se adjunta a cada tabla auditada. Deriva
-- company_id y record_id de la fila, y en UPDATE calcula los campos que
-- efectivamente cambiaron (ignora cambios de updated_at para no ensuciar).
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.record_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_company   uuid;
  v_record    uuid;
  v_old       jsonb;
  v_new       jsonb;
  v_changed   text[];
  v_key       text;
begin
  if tg_op = 'DELETE' then
    v_old := to_jsonb(old);
    v_new := null;
    v_company := (v_old->>'company_id')::uuid;
    v_record := (v_old->>'id')::uuid;
  elsif tg_op = 'INSERT' then
    v_old := null;
    v_new := to_jsonb(new);
    v_company := (v_new->>'company_id')::uuid;
    v_record := (v_new->>'id')::uuid;
  else -- UPDATE
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    v_company := (v_new->>'company_id')::uuid;
    v_record := (v_new->>'id')::uuid;
    -- Calcula campos cambiados, ignorando updated_at.
    v_changed := array(
      select key from jsonb_each(v_new)
      where key not in ('updated_at')
        and v_new->key is distinct from v_old->key
    );
    -- Si solo cambió updated_at (o nada relevante), no registra.
    if v_changed is null or array_length(v_changed, 1) is null then
      return new;
    end if;
  end if;

  insert into public.audit_logs (
    company_id, table_name, record_id, operation, old_data, new_data, changed_fields, performed_by
  ) values (
    v_company, tg_table_name, v_record, tg_op, v_old, v_new, v_changed, auth.uid()
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- Adjunta el trigger de auditoría a las tablas clave del negocio.
-- ────────────────────────────────────────────────────────────────────────────
do $$
declare
  v_table text;
  v_tables text[] := array[
    'products', 'suppliers', 'warehouses',
    'purchase_requests', 'purchase_orders',
    'goods_receipts', 'inventory_adjustments', 'stock_counts',
    'warehouse_transfers', 'dispatch_orders', 'dispatch_returns',
    'supplier_invoices', 'supplier_payments'
  ];
begin
  foreach v_table in array v_tables
  loop
    execute format(
      'create trigger %I_audit
         after insert or update or delete on public.%I
         for each row execute function public.record_audit()',
      v_table, v_table
    );
  end loop;
end$$;

-- ────────────────────────────────────────────────────────────────────────────
-- RLS: la bitácora es de solo lectura desde el cliente, con permiso audit.view.
-- La escriben solo los triggers (SECURITY DEFINER).
-- ────────────────────────────────────────────────────────────────────────────
alter table public.audit_logs enable row level security;

create policy audit_select on public.audit_logs
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('audit.view'));

grant select on public.audit_logs to authenticated;

-- ────────────────────────────────────────────────────────────────────────────
-- audit_trail: consulta la bitácora de un registro concreto (historial).
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.audit_trail(p_table text, p_record_id uuid)
returns table (
  id             bigint,
  operation      text,
  changed_fields text[],
  old_data       jsonb,
  new_data       jsonb,
  performed_by   uuid,
  performed_at   timestamptz
)
language sql
security definer
set search_path = public
as $$
  select id, operation, changed_fields, old_data, new_data, performed_by, performed_at
  from public.audit_logs
  where table_name = p_table
    and record_id = p_record_id
    and company_id = public.current_company_id()
    and public.has_permission('audit.view')
  order by performed_at desc;
$$;

grant execute on function public.audit_trail(text, uuid) to authenticated;
