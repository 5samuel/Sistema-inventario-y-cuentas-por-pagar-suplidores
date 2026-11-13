-- ============================================================================
-- MotechicoFarms — Migración 0012: Ajustes, conteo físico y transferencias
-- Documentos de cabecera + líneas. La aplicación al inventario se hace vía
-- funciones transaccionales (migración 0013).
-- ============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'adjustment_type') then
    create type public.adjustment_type as enum (
      'entry', 'exit', 'correction', 'loss', 'damage',
      'expiry', 'donation', 'internal_use', 'count_difference'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'adjustment_status') then
    create type public.adjustment_status as enum (
      'draft', 'pending_approval', 'approved', 'applied', 'rejected', 'cancelled'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'count_status') then
    create type public.count_status as enum (
      'scheduled', 'in_progress', 'pending_review', 'finished', 'cancelled'
    );
  end if;
  if not exists (select 1 from pg_type where typname = 'transfer_status') then
    create type public.transfer_status as enum (
      'draft', 'pending_approval', 'approved', 'preparing',
      'in_transit', 'partially_received', 'received', 'rejected', 'cancelled'
    );
  end if;
end$$;

-- ─── Ajustes de inventario ──────────────────────────────────────────────────
create table public.inventory_adjustments (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  warehouse_id     uuid not null references public.warehouses (id) on delete restrict,
  document_number  text,
  adjustment_type  public.adjustment_type not null,
  status           public.adjustment_status not null default 'draft',
  reason           text not null,
  notes            text,
  reference        text,
  requested_by     uuid,
  approved_by      uuid,
  applied_at       timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid,
  updated_by       uuid,
  constraint inventory_adjustments_reason_not_blank check (length(btrim(reason)) > 0)
);
create index inv_adjustments_company_idx on public.inventory_adjustments (company_id, status);
create index inv_adjustments_warehouse_idx on public.inventory_adjustments (warehouse_id);

create table public.inventory_adjustment_lines (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  adjustment_id  uuid not null references public.inventory_adjustments (id) on delete cascade,
  product_id     uuid not null references public.products (id) on delete restrict,
  quantity       numeric(18,4) not null,
  unit_cost      numeric(18,4) not null default 0,
  notes          text,
  constraint inv_adj_lines_qty_positive check (quantity > 0)
);
create index inv_adj_lines_adjustment_idx on public.inventory_adjustment_lines (adjustment_id);

-- ─── Conteo físico ──────────────────────────────────────────────────────────
create table public.stock_counts (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null references public.companies (id) on delete cascade,
  warehouse_id     uuid not null references public.warehouses (id) on delete restrict,
  document_number  text,
  status           public.count_status not null default 'scheduled',
  scheduled_date   date,
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid,
  finished_by      uuid,
  finished_at      timestamptz
);
create index stock_counts_company_idx on public.stock_counts (company_id, status);

create table public.stock_count_lines (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  stock_count_id    uuid not null references public.stock_counts (id) on delete cascade,
  product_id        uuid not null references public.products (id) on delete restrict,
  theoretical_qty   numeric(18,4) not null default 0,  -- stock congelado al iniciar
  counted_qty       numeric(18,4),                      -- null hasta que se cuenta
  difference        numeric(18,4) generated always as (
                       coalesce(counted_qty, 0) - theoretical_qty
                     ) stored,
  notes             text,
  constraint stock_count_line_unique unique (stock_count_id, product_id)
);
create index stock_count_lines_count_idx on public.stock_count_lines (stock_count_id);

-- ─── Transferencias entre almacenes ─────────────────────────────────────────
create table public.warehouse_transfers (
  id                    uuid primary key default gen_random_uuid(),
  company_id            uuid not null references public.companies (id) on delete cascade,
  document_number       text,
  source_warehouse_id   uuid not null references public.warehouses (id) on delete restrict,
  dest_warehouse_id     uuid not null references public.warehouses (id) on delete restrict,
  status                public.transfer_status not null default 'draft',
  notes                 text,
  requested_by          uuid,
  approved_by           uuid,
  shipped_at            timestamptz,
  received_at           timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  created_by            uuid,
  updated_by            uuid,
  constraint transfer_different_warehouses check (source_warehouse_id <> dest_warehouse_id)
);
create index transfers_company_idx on public.warehouse_transfers (company_id, status);

create table public.warehouse_transfer_lines (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  transfer_id    uuid not null references public.warehouse_transfers (id) on delete cascade,
  product_id     uuid not null references public.products (id) on delete restrict,
  quantity       numeric(18,4) not null,             -- solicitada / enviada
  received_qty   numeric(18,4) not null default 0,   -- acumulado recibido
  notes          text,
  constraint transfer_lines_qty_positive check (quantity > 0),
  constraint transfer_lines_received_check check (received_qty >= 0 and received_qty <= quantity)
);
create index transfer_lines_transfer_idx on public.warehouse_transfer_lines (transfer_id);

-- ─── Triggers updated_at ────────────────────────────────────────────────────
create trigger inv_adjustments_set_updated_at before update on public.inventory_adjustments
  for each row execute function public.set_updated_at();
create trigger stock_counts_set_updated_at before update on public.stock_counts
  for each row execute function public.set_updated_at();
create trigger transfers_set_updated_at before update on public.warehouse_transfers
  for each row execute function public.set_updated_at();
