-- ============================================================================
-- MotechicoFarms — Migración 0015: Compras (Fase 4)
-- Solicitudes de compra, órdenes de compra y sus líneas.
-- Las recepciones van en la migración 0016.
-- ============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'purchase_request_status') then
    create type public.purchase_request_status as enum (
      'draft', 'requested', 'in_review', 'approved',
      'rejected', 'converted', 'cancelled'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'purchase_order_status') then
    create type public.purchase_order_status as enum (
      'draft', 'pending_approval', 'approved', 'rejected',
      'partially_received', 'received', 'closed', 'cancelled'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'request_priority') then
    create type public.request_priority as enum ('low', 'normal', 'high', 'urgent');
  end if;
end$$;

-- ─── Solicitudes de compra ──────────────────────────────────────────────────
create table public.purchase_requests (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  document_number  text,
  warehouse_id     uuid references public.warehouses (id) on delete set null,
  status           public.purchase_request_status not null default 'draft',
  priority         public.request_priority not null default 'normal',
  required_date    date,
  requesting_area  text,
  justification    text,
  notes            text,
  requested_by     uuid,
  approved_by      uuid,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid,
  updated_by       uuid
);
create index pr_company_idx on public.purchase_requests (company_id, status);

create table public.purchase_request_lines (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  request_id  uuid not null references public.purchase_requests (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete restrict,
  quantity    numeric(18,4) not null,
  notes       text,
  constraint pr_lines_qty_positive check (quantity > 0)
);
create index pr_lines_request_idx on public.purchase_request_lines (request_id);

-- ─── Órdenes de compra ──────────────────────────────────────────────────────
create table public.purchase_orders (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies (id) on delete cascade,
  document_number    text,
  supplier_id        uuid not null references public.suppliers (id) on delete restrict,
  warehouse_id       uuid not null references public.warehouses (id) on delete restrict,
  request_id         uuid references public.purchase_requests (id) on delete set null,
  status             public.purchase_order_status not null default 'draft',
  payment_terms      text,
  currency           text not null default 'DOP',
  exchange_rate      numeric(18,6) not null default 1,
  expected_date      date,
  notes              text,
  subtotal           numeric(18,4) not null default 0,
  discount_total     numeric(18,4) not null default 0,
  tax_total          numeric(18,4) not null default 0,
  total              numeric(18,4) not null default 0,
  requested_by       uuid,
  approved_by        uuid,
  approved_at        timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  created_by         uuid,
  updated_by         uuid,
  constraint po_totals_non_negative check (
    subtotal >= 0 and discount_total >= 0 and tax_total >= 0 and total >= 0
  ),
  constraint po_exchange_positive check (exchange_rate > 0)
);
create index po_company_idx on public.purchase_orders (company_id, status);
create index po_supplier_idx on public.purchase_orders (supplier_id);

create table public.purchase_order_lines (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  order_id       uuid not null references public.purchase_orders (id) on delete cascade,
  product_id     uuid not null references public.products (id) on delete restrict,
  description    text,
  quantity       numeric(18,4) not null,
  unit_price     numeric(18,4) not null default 0,
  discount       numeric(18,4) not null default 0,
  tax_rate       numeric(9,4) not null default 0,     -- porcentaje (ej. 18.00)
  line_total     numeric(18,4) not null default 0,
  received_qty   numeric(18,4) not null default 0,    -- acumulado recibido
  constraint po_lines_qty_positive check (quantity > 0),
  constraint po_lines_received_check check (received_qty >= 0 and received_qty <= quantity),
  constraint po_lines_price_non_negative check (unit_price >= 0 and discount >= 0)
);
create index po_lines_order_idx on public.purchase_order_lines (order_id);

-- ─── Triggers updated_at ────────────────────────────────────────────────────
create trigger pr_set_updated_at before update on public.purchase_requests
  for each row execute function public.set_updated_at();
create trigger po_set_updated_at before update on public.purchase_orders
  for each row execute function public.set_updated_at();
