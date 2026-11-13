-- ============================================================================
-- MotechicoFarms — Migración 0006: Catálogos maestros (Fase 2)
-- Categorías, marcas, unidades de medida, productos (con imágenes),
-- suplidores (con contactos) y relación producto-suplidor.
-- Todo aislado por empresa, con borrado lógico donde aplica.
-- ============================================================================

-- ─── Enums de dominio de catálogos ──────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'product_type') then
    create type public.product_type as enum ('good', 'service', 'consumable');
  end if;
  if not exists (select 1 from pg_type where typname = 'product_status') then
    create type public.product_status as enum ('active', 'inactive', 'suspended');
  end if;
  if not exists (select 1 from pg_type where typname = 'supplier_status') then
    create type public.supplier_status as enum ('active', 'suspended', 'inactive');
  end if;
  if not exists (select 1 from pg_type where typname = 'supplier_id_type') then
    create type public.supplier_id_type as enum ('rnc', 'cedula', 'passport', 'other');
  end if;
end$$;

-- ─── Categorías ─────────────────────────────────────────────────────────────
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  code        text not null,
  name        text not null,
  description text,
  status      public.generic_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid,
  updated_by  uuid,
  deleted_at  timestamptz,
  constraint categories_company_code_key unique (company_id, code),
  constraint categories_name_not_blank check (length(btrim(name)) > 0)
);
create index categories_company_idx on public.categories (company_id) where deleted_at is null;

-- ─── Marcas ─────────────────────────────────────────────────────────────────
create table public.brands (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  code        text not null,
  name        text not null,
  status      public.generic_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid,
  updated_by  uuid,
  deleted_at  timestamptz,
  constraint brands_company_code_key unique (company_id, code),
  constraint brands_name_not_blank check (length(btrim(name)) > 0)
);
create index brands_company_idx on public.brands (company_id) where deleted_at is null;

-- ─── Unidades de medida ─────────────────────────────────────────────────────
create table public.units_of_measure (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  code        text not null,
  name        text not null,
  abbreviation text not null,
  status      public.generic_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid,
  updated_by  uuid,
  deleted_at  timestamptz,
  constraint uom_company_code_key unique (company_id, code),
  constraint uom_name_not_blank check (length(btrim(name)) > 0)
);
create index uom_company_idx on public.units_of_measure (company_id) where deleted_at is null;

-- ─── Productos ──────────────────────────────────────────────────────────────
create table public.products (
  id                 uuid primary key default gen_random_uuid(),
  company_id         uuid not null references public.companies (id) on delete cascade,
  internal_code      text not null,
  barcode            text,
  name               text not null,
  description        text,
  category_id        uuid references public.categories (id) on delete set null,
  brand_id           uuid references public.brands (id) on delete set null,
  unit_id            uuid references public.units_of_measure (id) on delete set null,
  product_type       public.product_type not null default 'good',
  tracks_inventory   boolean not null default true,
  tracks_lot         boolean not null default false,
  tracks_expiry      boolean not null default false,
  min_stock          numeric(18,4) not null default 0,
  max_stock          numeric(18,4) not null default 0,
  reorder_point      numeric(18,4) not null default 0,
  last_cost          numeric(18,4) not null default 0,
  average_cost       numeric(18,4) not null default 0,
  reference_price    numeric(18,4) not null default 0,
  weight             numeric(18,4),
  volume             numeric(18,4),
  image_url          text,
  status             public.product_status not null default 'active',
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  created_by         uuid,
  updated_by         uuid,
  deleted_at         timestamptz,
  constraint products_company_code_key unique (company_id, internal_code),
  constraint products_name_not_blank check (length(btrim(name)) > 0),
  constraint products_min_max_check check (max_stock = 0 or max_stock >= min_stock),
  constraint products_non_negative check (
    min_stock >= 0 and max_stock >= 0 and reorder_point >= 0
    and last_cost >= 0 and average_cost >= 0 and reference_price >= 0
  )
);
create index products_company_idx on public.products (company_id) where deleted_at is null;
create index products_category_idx on public.products (category_id);
create index products_brand_idx on public.products (brand_id);
create index products_status_idx on public.products (company_id, status) where deleted_at is null;
-- Búsqueda por barcode dentro de la empresa (parcial: solo con barcode).
create unique index products_company_barcode_key
  on public.products (company_id, barcode)
  where barcode is not null and deleted_at is null;

-- ─── Imágenes de producto ───────────────────────────────────────────────────
create table public.product_images (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  product_id  uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  is_primary  boolean not null default false,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  created_by  uuid
);
create index product_images_product_idx on public.product_images (product_id);

-- ─── Suplidores ─────────────────────────────────────────────────────────────
create table public.suppliers (
  id                uuid primary key default gen_random_uuid(),
  company_id        uuid not null references public.companies (id) on delete cascade,
  id_type           public.supplier_id_type not null default 'rnc',
  tax_id            text,
  legal_name        text not null,
  commercial_name   text,
  address           text,
  phone             text,
  email             text,
  main_contact      text,
  payment_terms     text,
  credit_days       integer not null default 0,
  currency          text not null default 'DOP',
  bank_account      text,
  status            public.supplier_status not null default 'active',
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  created_by        uuid,
  updated_by        uuid,
  deleted_at        timestamptz,
  constraint suppliers_legal_name_not_blank check (length(btrim(legal_name)) > 0),
  constraint suppliers_credit_days_check check (credit_days >= 0),
  constraint suppliers_email_check check (
    email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  )
);
-- El RNC/cédula es único por empresa cuando está presente.
create unique index suppliers_company_taxid_key
  on public.suppliers (company_id, tax_id)
  where tax_id is not null and deleted_at is null;
create index suppliers_company_idx on public.suppliers (company_id) where deleted_at is null;
create index suppliers_status_idx on public.suppliers (company_id, status) where deleted_at is null;

-- ─── Contactos de suplidor ──────────────────────────────────────────────────
create table public.supplier_contacts (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  supplier_id uuid not null references public.suppliers (id) on delete cascade,
  name        text not null,
  position    text,
  phone       text,
  email       text,
  is_primary  boolean not null default false,
  created_at  timestamptz not null default now(),
  created_by  uuid
);
create index supplier_contacts_supplier_idx on public.supplier_contacts (supplier_id);

-- ─── Relación producto ↔ suplidor ───────────────────────────────────────────
create table public.product_suppliers (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null references public.companies (id) on delete cascade,
  product_id      uuid not null references public.products (id) on delete cascade,
  supplier_id     uuid not null references public.suppliers (id) on delete cascade,
  supplier_sku    text,
  last_price      numeric(18,4) not null default 0,
  lead_time_days  integer not null default 0,
  is_preferred    boolean not null default false,
  created_at      timestamptz not null default now(),
  created_by      uuid,
  constraint product_suppliers_unique unique (product_id, supplier_id),
  constraint product_suppliers_lead_check check (lead_time_days >= 0),
  constraint product_suppliers_price_check check (last_price >= 0)
);
create index product_suppliers_product_idx on public.product_suppliers (product_id);
create index product_suppliers_supplier_idx on public.product_suppliers (supplier_id);

-- ─── Triggers updated_at ────────────────────────────────────────────────────
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();
create trigger brands_set_updated_at before update on public.brands
  for each row execute function public.set_updated_at();
create trigger uom_set_updated_at before update on public.units_of_measure
  for each row execute function public.set_updated_at();
create trigger products_set_updated_at before update on public.products
  for each row execute function public.set_updated_at();
create trigger suppliers_set_updated_at before update on public.suppliers
  for each row execute function public.set_updated_at();
