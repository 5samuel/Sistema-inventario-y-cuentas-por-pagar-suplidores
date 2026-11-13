-- ============================================================================
-- MotechicoFarms — Migración 0023: Cuentas por pagar (Fase 6)
-- Facturas de suplidores, pagos y aplicaciones pago↔factura.
-- Una factura puede vincularse a una OC recibida. Un pago puede aplicarse a
-- varias facturas (y una factura recibir varios pagos) vía payment_applications.
-- ============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'invoice_status') then
    create type public.invoice_status as enum (
      'draft', 'pending', 'partially_paid', 'paid', 'cancelled', 'void'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'payment_method') then
    create type public.payment_method as enum (
      'cash', 'transfer', 'check', 'card', 'credit_note', 'other'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'payment_status') then
    create type public.payment_status as enum ('draft', 'applied', 'cancelled');
  end if;
end$$;

-- ─── Facturas de suplidores ─────────────────────────────────────────────────
create table public.supplier_invoices (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  document_number  text,                 -- correlativo interno (FAC)
  supplier_id      uuid not null references public.suppliers (id) on delete restrict,
  order_id         uuid references public.purchase_orders (id) on delete set null,
  invoice_number   text not null,        -- número de la factura del suplidor (NCF)
  status           public.invoice_status not null default 'pending',
  currency         text not null default 'DOP',
  issue_date       date not null default current_date,
  due_date         date,
  subtotal         numeric(18,4) not null default 0,
  tax_total        numeric(18,4) not null default 0,
  total            numeric(18,4) not null default 0,
  paid_amount      numeric(18,4) not null default 0,
  -- balance derivado: lo que falta por pagar.
  balance          numeric(18,4) generated always as (total - paid_amount) stored,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid,
  updated_by       uuid,
  constraint si_totals_non_negative check (subtotal >= 0 and tax_total >= 0 and total >= 0),
  constraint si_paid_non_negative check (paid_amount >= 0),
  constraint si_paid_not_over check (paid_amount <= total),
  constraint si_invoice_number_not_blank check (length(btrim(invoice_number)) > 0),
  -- Evita registrar dos veces la misma factura del mismo suplidor.
  constraint si_unique_per_supplier unique (company_id, supplier_id, invoice_number)
);
create index si_company_idx on public.supplier_invoices (company_id, status);
create index si_supplier_idx on public.supplier_invoices (supplier_id);
create index si_order_idx on public.supplier_invoices (order_id);
create index si_due_idx on public.supplier_invoices (due_date) where status in ('pending', 'partially_paid');

create table public.supplier_invoice_lines (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies (id) on delete cascade,
  invoice_id   uuid not null references public.supplier_invoices (id) on delete cascade,
  description  text not null,
  quantity     numeric(18,4) not null default 1,
  unit_price   numeric(18,4) not null default 0,
  tax_rate     numeric(9,4) not null default 0,
  line_total   numeric(18,4) not null default 0,
  constraint sil_qty_positive check (quantity > 0)
);
create index sil_invoice_idx on public.supplier_invoice_lines (invoice_id);

-- ─── Pagos a suplidores ─────────────────────────────────────────────────────
create table public.supplier_payments (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  document_number  text,                 -- correlativo (PAG)
  supplier_id      uuid not null references public.suppliers (id) on delete restrict,
  status           public.payment_status not null default 'draft',
  method           public.payment_method not null default 'transfer',
  reference        text,                 -- No. de cheque / transferencia
  currency         text not null default 'DOP',
  amount           numeric(18,4) not null,
  applied_amount   numeric(18,4) not null default 0,
  payment_date     date not null default current_date,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid,
  updated_by       uuid,
  constraint sp_amount_positive check (amount > 0),
  constraint sp_applied_non_negative check (applied_amount >= 0 and applied_amount <= amount)
);
create index sp_company_idx on public.supplier_payments (company_id, status);
create index sp_supplier_idx on public.supplier_payments (supplier_id);

-- ─── Aplicaciones pago↔factura ──────────────────────────────────────────────
create table public.payment_applications (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies (id) on delete cascade,
  payment_id   uuid not null references public.supplier_payments (id) on delete cascade,
  invoice_id   uuid not null references public.supplier_invoices (id) on delete restrict,
  amount       numeric(18,4) not null,
  created_at   timestamptz not null default now(),
  constraint pa_amount_positive check (amount > 0),
  constraint pa_unique unique (payment_id, invoice_id)
);
create index pa_payment_idx on public.payment_applications (payment_id);
create index pa_invoice_idx on public.payment_applications (invoice_id);

-- ─── Triggers updated_at ────────────────────────────────────────────────────
create trigger si_set_updated_at before update on public.supplier_invoices
  for each row execute function public.set_updated_at();
create trigger sp_set_updated_at before update on public.supplier_payments
  for each row execute function public.set_updated_at();
