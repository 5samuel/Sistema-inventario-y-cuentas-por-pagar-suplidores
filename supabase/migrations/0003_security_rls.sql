-- ============================================================================
-- MotechicoFarms — Migración 0003: Políticas RLS
-- Aísla la información por empresa y aplica permisos a nivel de fila.
-- Regla base: nada es visible sin política explícita.
-- ============================================================================

alter table public.companies       enable row level security;
alter table public.branches        enable row level security;
alter table public.warehouses      enable row level security;
alter table public.profiles        enable row level security;
alter table public.roles           enable row level security;
alter table public.permissions     enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles      enable row level security;
alter table public.user_warehouses enable row level security;

-- ─── Companies ──────────────────────────────────────────────────────────────
-- El usuario ve solo su propia empresa. Solo un admin la modifica.
create policy companies_select on public.companies
  for select to authenticated
  using (id = public.current_company_id());

create policy companies_modify on public.companies
  for all to authenticated
  using (id = public.current_company_id() and public.is_admin())
  with check (id = public.current_company_id() and public.is_admin());

-- ─── Branches ───────────────────────────────────────────────────────────────
create policy branches_select on public.branches
  for select to authenticated
  using (company_id = public.current_company_id());

create policy branches_modify on public.branches
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('settings.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('settings.manage'));

-- ─── Warehouses ─────────────────────────────────────────────────────────────
-- Lectura: cualquier usuario de la empresa puede consultar el catálogo de
-- almacenes (necesario para selectores). La restricción por almacén asignado
-- se aplica sobre las tablas transaccionales, no sobre el catálogo.
create policy warehouses_select on public.warehouses
  for select to authenticated
  using (company_id = public.current_company_id());

create policy warehouses_modify on public.warehouses
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('warehouses.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('warehouses.manage'));

-- ─── Profiles ───────────────────────────────────────────────────────────────
-- Cada quien ve su propio perfil. Quien tenga users.view ve los de su empresa.
create policy profiles_select_self on public.profiles
  for select to authenticated
  using (id = auth.uid());

create policy profiles_select_company on public.profiles
  for select to authenticated
  using (
    company_id = public.current_company_id()
    and public.has_permission('users.view')
  );

-- Cada quien actualiza campos de su propio perfil (nombre, avatar).
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- La gestión de usuarios de la empresa requiere permiso.
create policy profiles_manage on public.profiles
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('users.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('users.manage'));

-- ─── Roles ──────────────────────────────────────────────────────────────────
-- Se ven los roles de sistema (company_id null) y los de la propia empresa.
create policy roles_select on public.roles
  for select to authenticated
  using (
    company_id is null
    or company_id = public.current_company_id()
  );

-- Solo se administran roles propios de la empresa (los de sistema son fijos).
create policy roles_modify on public.roles
  for all to authenticated
  using (
    company_id = public.current_company_id()
    and is_system = false
    and public.has_permission('roles.manage')
  )
  with check (
    company_id = public.current_company_id()
    and is_system = false
    and public.has_permission('roles.manage')
  );

-- ─── Permissions (catálogo de solo lectura para autenticados) ───────────────
create policy permissions_select on public.permissions
  for select to authenticated
  using (true);

-- ─── Role permissions ───────────────────────────────────────────────────────
create policy role_permissions_select on public.role_permissions
  for select to authenticated
  using (
    exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and (r.company_id is null or r.company_id = public.current_company_id())
    )
  );

create policy role_permissions_modify on public.role_permissions
  for all to authenticated
  using (
    public.has_permission('roles.manage')
    and exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and r.company_id = public.current_company_id()
        and r.is_system = false
    )
  )
  with check (
    public.has_permission('roles.manage')
    and exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and r.company_id = public.current_company_id()
        and r.is_system = false
    )
  );

-- ─── User roles ─────────────────────────────────────────────────────────────
-- El usuario ve sus propias asignaciones; users.view ve las de su empresa.
create policy user_roles_select_self on public.user_roles
  for select to authenticated
  using (user_id = auth.uid());

create policy user_roles_select_company on public.user_roles
  for select to authenticated
  using (
    public.has_permission('users.view')
    and exists (
      select 1 from public.profiles p
      where p.id = user_roles.user_id
        and p.company_id = public.current_company_id()
    )
  );

create policy user_roles_modify on public.user_roles
  for all to authenticated
  using (
    public.has_permission('users.manage')
    and exists (
      select 1 from public.profiles p
      where p.id = user_roles.user_id
        and p.company_id = public.current_company_id()
    )
  )
  with check (
    public.has_permission('users.manage')
    and exists (
      select 1 from public.profiles p
      where p.id = user_roles.user_id
        and p.company_id = public.current_company_id()
    )
  );

-- ─── User warehouses ────────────────────────────────────────────────────────
create policy user_warehouses_select_self on public.user_warehouses
  for select to authenticated
  using (user_id = auth.uid());

create policy user_warehouses_select_company on public.user_warehouses
  for select to authenticated
  using (
    public.has_permission('users.view')
    and exists (
      select 1 from public.profiles p
      where p.id = user_warehouses.user_id
        and p.company_id = public.current_company_id()
    )
  );

create policy user_warehouses_modify on public.user_warehouses
  for all to authenticated
  using (
    public.has_permission('users.manage')
    and exists (
      select 1 from public.profiles p
      where p.id = user_warehouses.user_id
        and p.company_id = public.current_company_id()
    )
  )
  with check (
    public.has_permission('users.manage')
    and exists (
      select 1 from public.profiles p
      where p.id = user_warehouses.user_id
        and p.company_id = public.current_company_id()
    )
  );
