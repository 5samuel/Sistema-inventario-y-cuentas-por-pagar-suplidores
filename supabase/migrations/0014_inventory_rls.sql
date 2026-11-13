-- ============================================================================
-- MotechicoFarms — Migración 0014: RLS del inventario (Fase 3)
-- balances y movements: solo lectura desde el cliente (los escriben las
-- funciones SECURITY DEFINER). Documentos: patrón view/manage por permiso.
-- ============================================================================

alter table public.inventory_balances          enable row level security;
alter table public.inventory_movements         enable row level security;
alter table public.document_sequences          enable row level security;
alter table public.inventory_adjustments       enable row level security;
alter table public.inventory_adjustment_lines  enable row level security;
alter table public.stock_counts                enable row level security;
alter table public.stock_count_lines           enable row level security;
alter table public.warehouse_transfers         enable row level security;
alter table public.warehouse_transfer_lines    enable row level security;

-- ─── Balances: lectura por empresa con permiso de inventario ────────────────
create policy inventory_balances_select on public.inventory_balances
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('inventory.view'));
-- Sin políticas de escritura: solo las funciones definer modifican balances.

-- ─── Kardex: lectura por empresa con permiso de inventario ──────────────────
create policy inventory_movements_select on public.inventory_movements
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('inventory.view'));
-- Sin INSERT/UPDATE/DELETE: el Kardex lo escriben solo las funciones definer
-- y los triggers de inmutabilidad impiden update/delete.

-- ─── Secuencias: lectura por empresa (informativo) ──────────────────────────
create policy document_sequences_select on public.document_sequences
  for select to authenticated
  using (company_id = public.current_company_id());

-- ─── Ajustes ────────────────────────────────────────────────────────────────
create policy adjustments_select on public.inventory_adjustments
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('adjustments.view'));

create policy adjustments_insert on public.inventory_adjustments
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('adjustments.manage'));

create policy adjustments_update on public.inventory_adjustments
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('adjustments.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('adjustments.manage'));

create policy adjustment_lines_select on public.inventory_adjustment_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('adjustments.view'));

create policy adjustment_lines_modify on public.inventory_adjustment_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('adjustments.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('adjustments.manage'));

-- ─── Conteos ────────────────────────────────────────────────────────────────
create policy counts_select on public.stock_counts
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('stock_counts.view'));

create policy counts_insert on public.stock_counts
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('stock_counts.manage'));

create policy counts_update on public.stock_counts
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('stock_counts.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('stock_counts.manage'));

create policy count_lines_select on public.stock_count_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('stock_counts.view'));

create policy count_lines_modify on public.stock_count_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('stock_counts.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('stock_counts.manage'));

-- ─── Transferencias ─────────────────────────────────────────────────────────
create policy transfers_select on public.warehouse_transfers
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('transfers.view'));

create policy transfers_insert on public.warehouse_transfers
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('transfers.manage'));

create policy transfers_update on public.warehouse_transfers
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('transfers.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('transfers.manage'));

create policy transfer_lines_select on public.warehouse_transfer_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('transfers.view'));

create policy transfer_lines_modify on public.warehouse_transfer_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('transfers.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('transfers.manage'));

-- GRANTs para las tablas nuevas (heredan del default privilege de 0005, pero
-- se declaran por claridad y reproducibilidad).
grant select, insert, update, delete on
  public.inventory_adjustments, public.inventory_adjustment_lines,
  public.stock_counts, public.stock_count_lines,
  public.warehouse_transfers, public.warehouse_transfer_lines
  to authenticated;
grant select on
  public.inventory_balances, public.inventory_movements, public.document_sequences
  to authenticated;
