-- ============================================================================
-- MotechicoFarms — Migración 0022: Permisos de devoluciones + RLS de despacho
-- Añade los permisos de devoluciones (no presentes en el catálogo inicial) y
-- define el RLS de todas las tablas de despacho (Fase 5).
-- ============================================================================

-- ─── Permisos nuevos (devoluciones) ─────────────────────────────────────────
insert into public.permissions (code, module, description) values
  ('dispatch_returns.view',   'Despacho', 'Ver devoluciones'),
  ('dispatch_returns.manage', 'Despacho', 'Registrar y procesar devoluciones')
on conflict (code) do nothing;

-- Otórgalos al rol de sistema 'despacho'.
do $$
declare
  v_role_id uuid;
begin
  select id into v_role_id from public.roles where code = 'despacho' and company_id is null;
  if v_role_id is not null then
    insert into public.role_permissions (role_id, permission_id)
    select v_role_id, p.id
    from public.permissions p
    where p.code in ('dispatch_returns.view', 'dispatch_returns.manage')
    on conflict do nothing;
  end if;
end$$;

-- ─── RLS ────────────────────────────────────────────────────────────────────
alter table public.dispatch_orders        enable row level security;
alter table public.dispatch_order_lines   enable row level security;
alter table public.delivery_notes         enable row level security;
alter table public.dispatch_returns       enable row level security;
alter table public.dispatch_return_lines  enable row level security;

-- ─── Pedidos de despacho ────────────────────────────────────────────────────
create policy do_select on public.dispatch_orders
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('dispatch_orders.view'));
create policy do_insert on public.dispatch_orders
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('dispatch_orders.manage'));
create policy do_update on public.dispatch_orders
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('dispatch_orders.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('dispatch_orders.manage'));

create policy do_lines_select on public.dispatch_order_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('dispatch_orders.view'));
create policy do_lines_modify on public.dispatch_order_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('dispatch_orders.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('dispatch_orders.manage'));

-- ─── Conduces ───────────────────────────────────────────────────────────────
create policy dn_select on public.delivery_notes
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('delivery_notes.view'));
create policy dn_modify on public.delivery_notes
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('delivery_notes.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('delivery_notes.manage'));

-- ─── Devoluciones ───────────────────────────────────────────────────────────
create policy dr_select on public.dispatch_returns
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('dispatch_returns.view'));
create policy dr_insert on public.dispatch_returns
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('dispatch_returns.manage'));
create policy dr_update on public.dispatch_returns
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('dispatch_returns.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('dispatch_returns.manage'));

create policy dr_lines_select on public.dispatch_return_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('dispatch_returns.view'));
create policy dr_lines_modify on public.dispatch_return_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('dispatch_returns.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('dispatch_returns.manage'));

-- GRANTs explícitos.
grant select, insert, update, delete on
  public.dispatch_orders, public.dispatch_order_lines,
  public.delivery_notes, public.dispatch_returns, public.dispatch_return_lines
  to authenticated;
