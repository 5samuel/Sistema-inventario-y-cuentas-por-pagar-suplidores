-- ============================================================================
-- MotechicoFarms — Migración 0010: Inventario, Kardex y correlativos (Fase 3)
--
-- Modelo:
--   inventory_movements  → Kardex INMUTABLE (append-only). Fuente de verdad.
--   inventory_balances   → saldo actual por (producto, almacén). Cache derivado
--                          mantenido por las funciones transaccionales.
--   document_sequences   → correlativos por empresa/tipo, seguros ante concurrencia.
-- ============================================================================

do $$
begin
  if not exists (select 1 from pg_type where typname = 'movement_direction') then
    create type public.movement_direction as enum ('in', 'out');
  end if;
  if not exists (select 1 from pg_type where typname = 'movement_type') then
    create type public.movement_type as enum (
      'receipt',            -- recepción de compra (Fase 4)
      'adjustment_in',      -- ajuste de entrada
      'adjustment_out',     -- ajuste de salida
      'transfer_out',       -- salida por transferencia
      'transfer_in',        -- entrada por transferencia
      'count_adjustment',   -- ajuste por conteo físico
      'dispatch',           -- salida por despacho (Fase 5)
      'initial'             -- carga inicial de inventario
    );
  end if;
end$$;

-- ─── Saldos de inventario ───────────────────────────────────────────────────
-- available = quantity - reserved. reserved lo usan pedidos/despachos (Fase 5).
create table public.inventory_balances (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  product_id    uuid not null references public.products (id) on delete cascade,
  warehouse_id  uuid not null references public.warehouses (id) on delete cascade,
  quantity      numeric(18,4) not null default 0,
  reserved      numeric(18,4) not null default 0,
  average_cost  numeric(18,4) not null default 0,
  updated_at    timestamptz not null default now(),
  constraint inventory_balances_unique unique (product_id, warehouse_id),
  constraint inventory_balances_qty_check check (quantity >= 0),
  constraint inventory_balances_reserved_check check (reserved >= 0 and reserved <= quantity)
);
create index inventory_balances_company_idx on public.inventory_balances (company_id);
create index inventory_balances_warehouse_idx on public.inventory_balances (warehouse_id);
create index inventory_balances_product_idx on public.inventory_balances (product_id);

-- ─── Kardex (movimientos) — INMUTABLE ───────────────────────────────────────
create table public.inventory_movements (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  product_id        uuid not null references public.products (id) on delete restrict,
  warehouse_id      uuid not null references public.warehouses (id) on delete restrict,
  direction         public.movement_direction not null,
  movement_type     public.movement_type not null,
  quantity          numeric(18,4) not null,
  balance_before    numeric(18,4) not null,
  balance_after     numeric(18,4) not null,
  unit_cost         numeric(18,4) not null default 0,
  total_cost        numeric(18,4) not null default 0,
  source_document   text,           -- p. ej. 'adjustment', 'transfer'
  source_id         uuid,           -- id del documento de origen
  document_number   text,           -- número visible (correlativo)
  notes             text,
  created_at        timestamptz not null default now(),
  created_by        uuid,
  constraint inventory_movements_qty_positive check (quantity > 0)
);
create index inventory_movements_product_wh_idx
  on public.inventory_movements (product_id, warehouse_id, created_at);
create index inventory_movements_company_idx on public.inventory_movements (company_id, created_at);
create index inventory_movements_source_idx on public.inventory_movements (source_document, source_id);

-- Inmutabilidad: prohibir UPDATE y DELETE sobre el Kardex.
create or replace function public.reject_kardex_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'El Kardex es inmutable. Las correcciones se hacen con movimientos inversos.'
    using errcode = '0A000';
end;
$$;

create trigger inventory_movements_no_update
  before update on public.inventory_movements
  for each row execute function public.reject_kardex_mutation();
create trigger inventory_movements_no_delete
  before delete on public.inventory_movements
  for each row execute function public.reject_kardex_mutation();

-- ─── Correlativos (document_sequences) ──────────────────────────────────────
create table public.document_sequences (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid not null references public.companies (id) on delete cascade,
  doc_type      text not null,      -- 'ADJ', 'TRF', 'CNT', 'OC', 'REC', ...
  prefix        text not null,
  current_year  integer not null,
  last_number   bigint not null default 0,
  padding       integer not null default 6,
  constraint document_sequences_unique unique (company_id, doc_type, current_year)
);
create index document_sequences_company_idx on public.document_sequences (company_id);

-- ============================================================================
-- next_document_number: genera el siguiente correlativo de forma atómica.
-- Usa UPDATE ... RETURNING con bloqueo implícito de fila para ser seguro ante
-- concurrencia. Formato: PREFIX-AÑO-000001.
-- ============================================================================
create or replace function public.next_document_number(
  p_company_id uuid,
  p_doc_type   text,
  p_prefix     text
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_year    integer := extract(year from now())::integer;
  v_number  bigint;
  v_padding integer;
begin
  -- Inserta la secuencia del año si no existe (idempotente ante concurrencia).
  insert into public.document_sequences (company_id, doc_type, prefix, current_year, last_number)
  values (p_company_id, p_doc_type, p_prefix, v_year, 0)
  on conflict (company_id, doc_type, current_year) do nothing;

  -- Incrementa de forma atómica y obtiene el nuevo valor.
  update public.document_sequences
    set last_number = last_number + 1
    where company_id = p_company_id
      and doc_type = p_doc_type
      and current_year = v_year
    returning last_number, padding into v_number, v_padding;

  return p_prefix || '-' || v_year || '-' || lpad(v_number::text, v_padding, '0');
end;
$$;

grant execute on function public.next_document_number(uuid, text, text) to authenticated;
