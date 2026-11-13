-- ============================================================================
-- MotechicoFarms — Migración 0002: Funciones auxiliares de seguridad
-- Se usan dentro de las políticas RLS y desde el cliente (RPC).
-- Todas son SECURITY DEFINER con search_path fijo para evitar escalada.
-- ============================================================================

-- Empresa del usuario autenticado.
create or replace function public.current_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id from public.profiles where id = auth.uid();
$$;

-- ¿El usuario tiene el rol indicado (por code)?
create or replace function public.has_role(role_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = auth.uid()
      and r.code = role_code
  );
$$;

-- ¿El usuario es administrador?
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_role('admin');
$$;

-- ¿El usuario tiene el permiso indicado (directo o vía admin)?
create or replace function public.has_permission(permission_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions p on p.id = rp.permission_id
    where ur.user_id = auth.uid()
      and p.code = permission_code
  );
$$;

-- ¿El usuario tiene acceso al almacén indicado?
-- Un admin ve todos los almacenes de su empresa; el resto, solo los asignados.
create or replace function public.has_warehouse_access(target_warehouse_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_admin() or exists (
      select 1 from public.user_warehouses uw
      where uw.user_id = auth.uid()
        and uw.warehouse_id = target_warehouse_id
    );
$$;

-- Permisos efectivos del usuario (consumido por el frontend vía RPC).
create or replace function public.current_user_permissions()
returns table (permission_code text)
language sql
stable
security definer
set search_path = public
as $$
  select distinct p.code
  from public.user_roles ur
  join public.role_permissions rp on rp.role_id = ur.role_id
  join public.permissions p on p.id = rp.permission_id
  where ur.user_id = auth.uid();
$$;

-- Permisos de ejecución para el rol autenticado.
grant execute on function public.current_company_id() to authenticated;
grant execute on function public.has_role(text) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.has_permission(text) to authenticated;
grant execute on function public.has_warehouse_access(uuid) to authenticated;
grant execute on function public.current_user_permissions() to authenticated;
