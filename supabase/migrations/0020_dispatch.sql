-- ============================================================================
-- MotechicoFarms — Migración 0020: Despacho (Fase 5)
-- Pedidos de salida, conduces (notas de entrega) y devoluciones.
-- ============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'dispatch_status') then
    create type public.dispatch_status as enum (
      'draft', 'pending_approval', 'approved', 'preparing',
      'dispatched', 'delivered', 'partially_returned', 'returned',
      'rejected', 'cancelled'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'return_status') then
    create type public.return_status as enum (
      'draft', 'confirmed', 'cancelled'
    );
  end if;
end$$;

-- ─── Pedidos de despacho ────────────────────────────────────────────────────
create table public.dispatch_orders (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  document_number   text,
  warehouse_id      uuid not null references public.warehouses (id) on delete restrict,
  customer_name     text not null,
  customer_document text,
  customer_address  text,
  status            public.dispatch_status not null default 'draft',
  required_date     date,
  notes             text,
  requested_by      uuid,
  approved_by       uuid,
  approved_at       timestamptz,
  dispatched_at     timestamptz,
  delivered_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid,
  updated_by        uuid,
  constraint dispatch_customer_not_blank check (length(btrim(customer_name)) > 0)
);
create index dispatch_company_idx on public.dispatch_orders (company_id, status);
create index dispatch_warehouse_idx on public.dispatch_orders (warehouse_id);

create table public.dispatch_order_lines (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  dispatch_id    uuid not null references public.dispatch_orders (id) on delete cascade,
  product_id     uuid not null references public.products (id) on delete restrict,
  quantity       numeric(18,4) not null,           -- solicitada / a despachar
  dispatched_qty numeric(18,4) not null default 0, -- efectivamente despachada
  returned_qty   numeric(18,4) not null default 0, -- devuelta luego
  unit_price     numeric(18,4) not null default 0,
  notes          text,
  constraint dispatch_lines_qty_positive check (quantity > 0),
  constraint dispatch_lines_dispatched_check check (dispatched_qty >= 0 and dispatched_qty <= quantity),
  constraint dispatch_lines_returned_check check (returned_qty >= 0 and returned_qty <= dispatched_qty)
);
create index dispatch_lines_dispatch_idx on public.dispatch_order_lines (dispatch_id);

-- ─── Conduces / notas de entrega ────────────────────────────────────────────
create table public.delivery_notes (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  document_number   text,
  dispatch_id       uuid not null references public.dispatch_orders (id) on delete restrict,
  carrier           text,           -- transportista
  vehicle_plate     text,
  driver_name       text,
  dispatched_at     timestamptz not null default now(),
  notes             text,
  created_at        timestamptz not null default now(),
  created_by        uuid
);
create index delivery_notes_dispatch_idx on public.delivery_notes (dispatch_id);
create index delivery_notes_company_idx on public.delivery_notes (company_id);

-- ─── Devoluciones ───────────────────────────────────────────────────────────
create table public.dispatch_returns (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  document_number   text,
  dispatch_id       uuid not null references public.dispatch_orders (id) on delete restrict,
  warehouse_id      uuid not null references public.warehouses (id) on delete restrict,
  status            public.return_status not null default 'draft',
  reason            text not null,
  return_date       date not null default current_date,
  notes             text,
  processed_by      uuid,
  confirmed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid,
  updated_by        uuid,
  constraint returns_reason_not_blank check (length(btrim(reason)) > 0)
);
create index returns_dispatch_idx on public.dispatch_returns (dispatch_id);
create index returns_company_idx on public.dispatch_returns (company_id, status);

create table public.dispatch_return_lines (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies (id) on delete cascade,
  return_id           uuid not null references public.dispatch_returns (id) on delete cascade,
  dispatch_line_id    uuid not null references public.dispatch_order_lines (id) on delete restrict,
  product_id          uuid not null references public.products (id) on delete restrict,
  quantity            numeric(18,4) not null,      -- cantidad devuelta
  restock             boolean not null default true, -- ¿reingresa al inventario?
  unit_cost           numeric(18,4) not null default 0,
  notes               text,
  constraint return_lines_qty_positive check (quantity > 0)
);
create index return_lines_return_idx on public.dispatch_return_lines (return_id);

-- ─── Triggers updated_at ────────────────────────────────────────────────────
create trigger dispatch_set_updated_at before update on public.dispatch_orders
  for each row execute function public.set_updated_at();
create trigger returns_set_updated_at before update on public.dispatch_returns
  for each row execute function public.set_updated_at();
