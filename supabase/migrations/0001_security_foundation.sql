-- ============================================================================
-- MotechicoFarms — Migración 0001: Fundamento de seguridad
-- Empresas, sucursales, almacenes, perfiles, roles, permisos y asignaciones.
-- Multicompañía y multialmacén desde el origen.
-- ============================================================================

-- gen_random_uuid() está en el núcleo de PostgreSQL 13+. pgcrypto se intenta
-- por compatibilidad pero no es obligatorio; si no está disponible, el esquema
-- funciona igual. En Supabase gestionado la extensión ya viene instalada.
do $$
begin
  create extension if not exists "pgcrypto";
exception when others then
  raise notice 'pgcrypto no disponible; se usa gen_random_uuid() del núcleo.';
end$$;

-- ─── Enums de dominio ───────────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_status') then
    create type public.user_status as enum ('active', 'inactive', 'blocked');
  end if;
  if not exists (select 1 from pg_type where typname = 'generic_status') then
    create type public.generic_status as enum ('active', 'inactive', 'suspended');
  end if;
end$$;

-- ─── Empresas ───────────────────────────────────────────────────────────────
create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  name        text not null,
  tax_id      text,
  status      public.generic_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid,
  updated_by  uuid,
  deleted_at  timestamptz,
  constraint companies_code_key unique (code),
  constraint companies_name_not_blank check (length(btrim(name)) > 0)
);

-- ─── Sucursales ─────────────────────────────────────────────────────────────
create table public.branches (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies (id) on delete cascade,
  code        text not null,
  name        text not null,
  address     text,
  status      public.generic_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid,
  updated_by  uuid,
  deleted_at  timestamptz,
  constraint branches_company_code_key unique (company_id, code)
);
create index branches_company_idx on public.branches (company_id);

-- ─── Almacenes ──────────────────────────────────────────────────────────────
create table public.warehouses (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null references public.companies (id) on delete cascade,
  branch_id      uuid references public.branches (id) on delete set null,
  code           text not null,
  name           text not null,
  description    text,
  address        text,
  responsible    text,
  status         public.generic_status not null default 'active',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  created_by     uuid,
  updated_by     uuid,
  deleted_at     timestamptz,
  constraint warehouses_company_code_key unique (company_id, code)
);
create index warehouses_company_idx on public.warehouses (company_id);
create index warehouses_branch_idx on public.warehouses (branch_id);

-- ─── Perfiles (1:1 con auth.users) ──────────────────────────────────────────
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  company_id  uuid references public.companies (id) on delete set null,
  full_name   text not null,
  email       text not null,
  avatar_url  text,
  status      public.user_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_email_key unique (email)
);
create index profiles_company_idx on public.profiles (company_id);

-- ─── Roles ──────────────────────────────────────────────────────────────────
-- company_id null = rol de sistema disponible para todas las empresas.
create table public.roles (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid references public.companies (id) on delete cascade,
  code        text not null,
  name        text not null,
  description text,
  is_system   boolean not null default false,
  created_at  timestamptz not null default now(),
  constraint roles_scope_code_key unique (company_id, code)
);
create index roles_company_idx on public.roles (company_id);

-- ─── Permisos (catálogo global) ─────────────────────────────────────────────
create table public.permissions (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  module      text not null,
  description text,
  constraint permissions_code_key unique (code)
);
create index permissions_module_idx on public.permissions (module);

-- ─── Relación rol → permisos ────────────────────────────────────────────────
create table public.role_permissions (
  role_id       uuid not null references public.roles (id) on delete cascade,
  permission_id uuid not null references public.permissions (id) on delete cascade,
  primary key (role_id, permission_id)
);

-- ─── Relación usuario → roles ───────────────────────────────────────────────
create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role_id uuid not null references public.roles (id) on delete cascade,
  primary key (user_id, role_id)
);

-- ─── Relación usuario → almacenes ───────────────────────────────────────────
create table public.user_warehouses (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  warehouse_id uuid not null references public.warehouses (id) on delete cascade,
  primary key (user_id, warehouse_id)
);
create index user_warehouses_warehouse_idx on public.user_warehouses (warehouse_id);

-- ============================================================================
-- Disparador: mantener updated_at
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger companies_set_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();
create trigger branches_set_updated_at
  before update on public.branches
  for each row execute function public.set_updated_at();
create trigger warehouses_set_updated_at
  before update on public.warehouses
  for each row execute function public.set_updated_at();
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ============================================================================
-- Alta automática de perfil al crear un usuario en auth.users
-- El full_name se toma de raw_user_meta_data; company_id se asigna luego.
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    'active'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
