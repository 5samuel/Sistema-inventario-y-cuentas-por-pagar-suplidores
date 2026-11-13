-- ============================================================================
-- MotechicoFarms — Migración 0028: Parámetros del sistema y notificaciones
-- ============================================================================

-- ─── Permiso nuevo de notificaciones ────────────────────────────────────────
insert into public.permissions (code, module, description) values
  ('notifications.view', 'Sistema', 'Ver notificaciones propias')
on conflict (code) do nothing;

-- Otórgalo a todos los roles de sistema (todos deben poder ver sus avisos).
do $$
declare v_perm uuid;
begin
  select id into v_perm from public.permissions where code = 'notifications.view';
  insert into public.role_permissions (role_id, permission_id)
  select r.id, v_perm from public.roles r where r.company_id is null and r.code <> 'admin'
  on conflict do nothing;
end$$;

-- ============================================================================
-- Parámetros del sistema: clave/valor tipado por empresa. Aquí viven ajustes
-- como % de ITBIS por defecto, moneda base, umbral de aprobación de OC, etc.
-- ============================================================================
create table public.system_parameters (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  key           text not null,
  value         text,
  value_type    text not null default 'string',  -- string | number | boolean | json
  description   text,
  updated_at    timestamptz not null default now(),
  updated_by    uuid,
  constraint system_parameters_unique unique (company_id, key)
);
create index system_parameters_company_idx on public.system_parameters (company_id);

create trigger system_parameters_set_updated_at before update on public.system_parameters
  for each row execute function public.set_updated_at();

-- get_parameter: lee un parámetro con valor por defecto si no existe.
create or replace function public.get_parameter(p_key text, p_default text default null)
returns text
language sql
security definer
set search_path = public
as $$
  select coalesce(
    (select value from public.system_parameters
      where company_id = public.current_company_id() and key = p_key),
    p_default
  );
$$;

-- set_parameter: crea o actualiza un parámetro (requiere settings.manage).
create or replace function public.set_parameter(
  p_key         text,
  p_value       text,
  p_value_type  text default 'string',
  p_description text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_permission('settings.manage') then
    raise exception 'Sin permiso para modificar parámetros.' using errcode = '42501';
  end if;

  insert into public.system_parameters (company_id, key, value, value_type, description, updated_by)
  values (public.current_company_id(), p_key, p_value, p_value_type, p_description, auth.uid())
  on conflict (company_id, key)
  do update set value = excluded.value,
                value_type = excluded.value_type,
                description = coalesce(excluded.description, public.system_parameters.description),
                updated_by = auth.uid(),
                updated_at = now();
end;
$$;

alter table public.system_parameters enable row level security;

create policy sysparam_select on public.system_parameters
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('settings.view'));
-- La escritura pasa por set_parameter (SECURITY DEFINER); sin políticas de write.

grant select on public.system_parameters to authenticated;
grant execute on function public.get_parameter(text, text) to authenticated;
grant execute on function public.set_parameter(text, text, text, text) to authenticated;

-- ============================================================================
-- Notificaciones por usuario. Generadas por eventos del sistema (stock bajo,
-- factura por vencer, etc.). Cada usuario ve solo las suyas.
-- ============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'notification_type') then
    create type public.notification_type as enum (
      'info', 'warning', 'success', 'error'
    );
  end if;
end$$;

create table public.notifications (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  user_id       uuid not null,
  type          public.notification_type not null default 'info',
  title         text not null,
  body          text,
  link          text,                 -- ruta interna a la que dirige
  read_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, read_at, created_at desc);
create index notifications_company_idx on public.notifications (company_id);

alter table public.notifications enable row level security;

-- Cada usuario ve y marca leídas SOLO sus notificaciones.
create policy notifications_select on public.notifications
  for select to authenticated
  using (user_id = auth.uid() and company_id = public.current_company_id());
create policy notifications_update on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, update on public.notifications to authenticated;

-- create_notification: inserta una notificación para un usuario (SECURITY
-- DEFINER; la usan procesos del sistema y otras funciones).
create or replace function public.create_notification(
  p_company_id uuid,
  p_user_id    uuid,
  p_type       public.notification_type,
  p_title      text,
  p_body       text default null,
  p_link       text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  insert into public.notifications (company_id, user_id, type, title, body, link)
  values (p_company_id, p_user_id, p_type, p_title, p_body, p_link)
  returning id into v_id;
  return v_id;
end;
$$;

-- mark_notifications_read: marca como leídas las notificaciones del usuario
-- actual (todas, o una específica).
create or replace function public.mark_notifications_read(p_notification_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.notifications
    set read_at = now()
    where user_id = auth.uid()
      and read_at is null
      and (p_notification_id is null or id = p_notification_id);
end;
$$;

grant execute on function public.create_notification(uuid, uuid, public.notification_type, text, text, text) to authenticated;
grant execute on function public.mark_notifications_read(uuid) to authenticated;
