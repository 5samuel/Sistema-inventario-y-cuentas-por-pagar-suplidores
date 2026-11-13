-- ============================================================================
-- MotechicoFarms — Migración 0018: RLS de compras (Fase 4)
-- Patrón view/manage por permiso, aislado por empresa.
-- ============================================================================

alter table public.purchase_requests          enable row level security;
alter table public.purchase_request_lines     enable row level security;
alter table public.purchase_orders            enable row level security;
alter table public.purchase_order_lines       enable row level security;
alter table public.goods_receipts             enable row level security;
alter table public.goods_receipt_lines        enable row level security;
alter table public.goods_receipt_attachments  enable row level security;

-- ─── Solicitudes de compra ──────────────────────────────────────────────────
create policy pr_select on public.purchase_requests
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('purchase_requests.view'));
create policy pr_insert on public.purchase_requests
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('purchase_requests.manage'));
create policy pr_update on public.purchase_requests
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('purchase_requests.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('purchase_requests.manage'));

create policy pr_lines_select on public.purchase_request_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('purchase_requests.view'));
create policy pr_lines_modify on public.purchase_request_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('purchase_requests.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('purchase_requests.manage'));

-- ─── Órdenes de compra ──────────────────────────────────────────────────────
create policy po_select on public.purchase_orders
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('purchase_orders.view'));
create policy po_insert on public.purchase_orders
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('purchase_orders.manage'));
create policy po_update on public.purchase_orders
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('purchase_orders.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('purchase_orders.manage'));

create policy po_lines_select on public.purchase_order_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('purchase_orders.view'));
create policy po_lines_modify on public.purchase_order_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('purchase_orders.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('purchase_orders.manage'));

-- ─── Recepciones ────────────────────────────────────────────────────────────
create policy gr_select on public.goods_receipts
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('goods_receipts.view'));
create policy gr_insert on public.goods_receipts
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'));
create policy gr_update on public.goods_receipts
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'));

create policy gr_lines_select on public.goods_receipt_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('goods_receipts.view'));
create policy gr_lines_modify on public.goods_receipt_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'));

create policy gr_attachments_select on public.goods_receipt_attachments
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('goods_receipts.view'));
create policy gr_attachments_modify on public.goods_receipt_attachments
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'));

-- GRANTs explícitos.
grant select, insert, update, delete on
  public.purchase_requests, public.purchase_request_lines,
  public.purchase_orders, public.purchase_order_lines,
  public.goods_receipts, public.goods_receipt_lines, public.goods_receipt_attachments
  to authenticated;
