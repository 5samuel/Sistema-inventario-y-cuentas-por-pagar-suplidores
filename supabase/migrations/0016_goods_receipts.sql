-- ============================================================================
-- MotechicoFarms — Migración 0016: Recepción de mercancía (Fase 4)
-- Recepciones (completas y parciales) contra órdenes de compra aprobadas.
-- ============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'goods_receipt_status') then
    create type public.goods_receipt_status as enum (
      'draft', 'confirmed', 'cancelled'
    );
  end if;
end$$;

-- ─── Recepciones ────────────────────────────────────────────────────────────
create table public.goods_receipts (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  document_number   text,
  order_id          uuid not null references public.purchase_orders (id) on delete restrict,
  warehouse_id      uuid not null references public.warehouses (id) on delete restrict,
  status            public.goods_receipt_status not null default 'draft',
  receipt_date      date not null default current_date,
  supplier_invoice  text,
  notes             text,
  received_by       uuid,
  confirmed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid,
  updated_by        uuid
);
create index gr_company_idx on public.goods_receipts (company_id, status);
create index gr_order_idx on public.goods_receipts (order_id);

create table public.goods_receipt_lines (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  receipt_id        uuid not null references public.goods_receipts (id) on delete cascade,
  order_line_id     uuid not null references public.purchase_order_lines (id) on delete restrict,
  product_id        uuid not null references public.products (id) on delete restrict,
  received_qty      numeric(18,4) not null default 0,   -- lo que entra al inventario
  damaged_qty       numeric(18,4) not null default 0,   -- rechazado, no entra
  unit_cost         numeric(18,4) not null default 0,
  lot               text,
  expiry_date       date,
  notes             text,
  constraint gr_lines_qty_non_negative check (received_qty >= 0 and damaged_qty >= 0),
  constraint gr_lines_something check (received_qty > 0 or damaged_qty > 0)
);
create index gr_lines_receipt_idx on public.goods_receipt_lines (receipt_id);
create index gr_lines_order_line_idx on public.goods_receipt_lines (order_line_id);

create table public.goods_receipt_attachments (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  receipt_id    uuid not null references public.goods_receipts (id) on delete cascade,
  storage_path  text not null,
  file_name     text,
  created_at    timestamptz not null default now(),
  created_by    uuid
);
create index gr_attachments_receipt_idx on public.goods_receipt_attachments (receipt_id);

create trigger gr_set_updated_at before update on public.goods_receipts
  for each row execute function public.set_updated_at();
