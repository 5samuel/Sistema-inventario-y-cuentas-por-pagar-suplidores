-- ============================================================================
-- MotechicoFarms — Migración 0025: RLS de cuentas por pagar (Fase 6)
-- Patrón view/manage por permiso, aislado por empresa.
-- ============================================================================

alter table public.supplier_invoices       enable row level security;
alter table public.supplier_invoice_lines  enable row level security;
alter table public.supplier_payments       enable row level security;
alter table public.payment_applications    enable row level security;

-- ─── Facturas ───────────────────────────────────────────────────────────────
create policy si_select on public.supplier_invoices
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('supplier_invoices.view'));
create policy si_insert on public.supplier_invoices
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('supplier_invoices.manage'));
create policy si_update on public.supplier_invoices
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('supplier_invoices.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('supplier_invoices.manage'));

create policy sil_select on public.supplier_invoice_lines
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('supplier_invoices.view'));
create policy sil_modify on public.supplier_invoice_lines
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('supplier_invoices.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('supplier_invoices.manage'));

-- ─── Pagos ──────────────────────────────────────────────────────────────────
create policy sp_select on public.supplier_payments
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('supplier_payments.view'));
create policy sp_insert on public.supplier_payments
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('supplier_payments.manage'));
create policy sp_update on public.supplier_payments
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('supplier_payments.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('supplier_payments.manage'));

-- ─── Aplicaciones pago↔factura ──────────────────────────────────────────────
-- Solo lectura desde el cliente; las escribe apply_payment (SECURITY DEFINER).
create policy pa_select on public.payment_applications
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('supplier_payments.view'));

grant select, insert, update, delete on
  public.supplier_invoices, public.supplier_invoice_lines, public.supplier_payments
  to authenticated;
grant select on public.payment_applications to authenticated;
