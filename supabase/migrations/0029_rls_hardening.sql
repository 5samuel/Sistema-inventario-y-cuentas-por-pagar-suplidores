-- ============================================================================
-- MotechicoFarms — Migración 0029: Endurecimiento RLS para producción (Fase 9)
--
-- Las políticas FOR ALL de la Fase 1 (companies, branches, warehouses, roles,
-- role_permissions, user_roles, user_warehouses) se auditaron y NO presentan
-- fuga entre empresas ni escalada de privilegios (verificado con SQL real):
-- tanto SELECT como FOR ALL filtran por current_company_id() y por permiso.
--
-- No obstante, como buena práctica defensiva se reemplazan por políticas
-- explícitas INSERT/UPDATE/DELETE. Esto evita que la cláusula USING de una
-- política FOR ALL se combine por OR con la de SELECT en el futuro y amplíe
-- la visibilidad de lectura de forma no intencionada. El comportamiento
-- observable no cambia; la superficie de riesgo sí se reduce.
-- ============================================================================

-- ─── Companies ──────────────────────────────────────────────────────────────
drop policy if exists companies_modify on public.companies;
drop policy if exists companies_update on public.companies;
create policy companies_update on public.companies
  for update to authenticated
  using (id = public.current_company_id() and public.is_admin())
  with check (id = public.current_company_id() and public.is_admin());
-- Sin INSERT/DELETE desde el cliente: la creación/baja de empresas es un
-- proceso administrativo fuera del alcance del usuario autenticado.

-- ─── Branches ───────────────────────────────────────────────────────────────
drop policy if exists branches_modify on public.branches;
drop policy if exists branches_insert on public.branches;
create policy branches_insert on public.branches
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('settings.manage'));
drop policy if exists branches_update on public.branches;
create policy branches_update on public.branches
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('settings.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('settings.manage'));
drop policy if exists branches_delete on public.branches;
create policy branches_delete on public.branches
  for delete to authenticated
  using (company_id = public.current_company_id() and public.has_permission('settings.manage'));

-- ─── Warehouses ─────────────────────────────────────────────────────────────
drop policy if exists warehouses_modify on public.warehouses;
drop policy if exists warehouses_insert on public.warehouses;
create policy warehouses_insert on public.warehouses
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('warehouses.manage'));
drop policy if exists warehouses_update on public.warehouses;
create policy warehouses_update on public.warehouses
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('warehouses.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('warehouses.manage'));
drop policy if exists warehouses_delete on public.warehouses;
create policy warehouses_delete on public.warehouses
  for delete to authenticated
  using (company_id = public.current_company_id() and public.has_permission('warehouses.manage'));

-- ─── Roles ──────────────────────────────────────────────────────────────────
drop policy if exists roles_modify on public.roles;
drop policy if exists roles_insert on public.roles;
create policy roles_insert on public.roles
  for insert to authenticated
  with check (
    company_id = public.current_company_id()
    and is_system = false
    and public.has_permission('roles.manage')
  );
drop policy if exists roles_update on public.roles;
create policy roles_update on public.roles
  for update to authenticated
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
drop policy if exists roles_delete on public.roles;
create policy roles_delete on public.roles
  for delete to authenticated
  using (
    company_id = public.current_company_id()
    and is_system = false
    and public.has_permission('roles.manage')
  );

-- ─── Role permissions ───────────────────────────────────────────────────────
drop policy if exists role_permissions_modify on public.role_permissions;
drop policy if exists role_permissions_insert on public.role_permissions;
create policy role_permissions_insert on public.role_permissions
  for insert to authenticated
  with check (
    public.has_permission('roles.manage')
    and exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and r.company_id = public.current_company_id()
        and r.is_system = false
    )
  );
drop policy if exists role_permissions_delete on public.role_permissions;
create policy role_permissions_delete on public.role_permissions
  for delete to authenticated
  using (
    public.has_permission('roles.manage')
    and exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and r.company_id = public.current_company_id()
        and r.is_system = false
    )
  );

-- ─── User roles ─────────────────────────────────────────────────────────────
drop policy if exists user_roles_modify on public.user_roles;
drop policy if exists user_roles_insert on public.user_roles;
create policy user_roles_insert on public.user_roles
  for insert to authenticated
  with check (
    public.has_permission('users.manage')
    and exists (
      select 1 from public.profiles p
      where p.id = user_roles.user_id
        and p.company_id = public.current_company_id()
    )
  );
drop policy if exists user_roles_delete on public.user_roles;
create policy user_roles_delete on public.user_roles
  for delete to authenticated
  using (
    public.has_permission('users.manage')
    and exists (
      select 1 from public.profiles p
      where p.id = user_roles.user_id
        and p.company_id = public.current_company_id()
    )
  );

-- ─── User warehouses ────────────────────────────────────────────────────────
drop policy if exists user_warehouses_modify on public.user_warehouses;
drop policy if exists user_warehouses_insert on public.user_warehouses;
create policy user_warehouses_insert on public.user_warehouses
  for insert to authenticated
  with check (
    public.has_permission('users.manage')
    and exists (
      select 1 from public.profiles p
      where p.id = user_warehouses.user_id
        and p.company_id = public.current_company_id()
    )
  );
drop policy if exists user_warehouses_delete on public.user_warehouses;
create policy user_warehouses_delete on public.user_warehouses
  for delete to authenticated
  using (
    public.has_permission('users.manage')
    and exists (
      select 1 from public.profiles p
      where p.id = user_warehouses.user_id
        and p.company_id = public.current_company_id()
    )
  );
