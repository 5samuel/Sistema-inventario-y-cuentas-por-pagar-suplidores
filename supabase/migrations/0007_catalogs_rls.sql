-- ============================================================================
-- MotechicoFarms — Migración 0007: RLS de catálogos (Fase 2)
-- Aislamiento por empresa + permisos de vista/gestión por tabla.
-- ============================================================================

alter table public.categories        enable row level security;
alter table public.brands            enable row level security;
alter table public.units_of_measure  enable row level security;
alter table public.products          enable row level security;
alter table public.product_images    enable row level security;
alter table public.suppliers         enable row level security;
alter table public.supplier_contacts enable row level security;
alter table public.product_suppliers enable row level security;

-- Los catálogos base (categorías, marcas, unidades) los ven todos los
-- usuarios de la empresa —son necesarios para armar formularios de producto—
-- y los gestiona quien tenga products.manage o settings.manage.

-- ─── Categorías ─────────────────────────────────────────────────────────────
create policy categories_select on public.categories
  for select to authenticated
  using (company_id = public.current_company_id() and deleted_at is null);

create policy categories_modify on public.categories
  for all to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')))
  with check (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

-- ─── Marcas ─────────────────────────────────────────────────────────────────
create policy brands_select on public.brands
  for select to authenticated
  using (company_id = public.current_company_id() and deleted_at is null);

create policy brands_modify on public.brands
  for all to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')))
  with check (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

-- ─── Unidades de medida ─────────────────────────────────────────────────────
create policy uom_select on public.units_of_measure
  for select to authenticated
  using (company_id = public.current_company_id() and deleted_at is null);

create policy uom_modify on public.units_of_measure
  for all to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')))
  with check (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

-- ─── Productos ──────────────────────────────────────────────────────────────
create policy products_select on public.products
  for select to authenticated
  using (company_id = public.current_company_id()
         and deleted_at is null
         and public.has_permission('products.view'));

create policy products_modify on public.products
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('products.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('products.manage'));

-- ─── Imágenes de producto ───────────────────────────────────────────────────
create policy product_images_select on public.product_images
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('products.view'));

create policy product_images_modify on public.product_images
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('products.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('products.manage'));

-- ─── Suplidores ─────────────────────────────────────────────────────────────
create policy suppliers_select on public.suppliers
  for select to authenticated
  using (company_id = public.current_company_id()
         and deleted_at is null
         and public.has_permission('suppliers.view'));

create policy suppliers_modify on public.suppliers
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('suppliers.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('suppliers.manage'));

-- ─── Contactos de suplidor ──────────────────────────────────────────────────
create policy supplier_contacts_select on public.supplier_contacts
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('suppliers.view'));

create policy supplier_contacts_modify on public.supplier_contacts
  for all to authenticated
  using (company_id = public.current_company_id() and public.has_permission('suppliers.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('suppliers.manage'));

-- ─── Producto ↔ suplidor ────────────────────────────────────────────────────
-- Se puede ver con permiso de productos o de suplidores (relación compartida).
create policy product_suppliers_select on public.product_suppliers
  for select to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.view') or public.has_permission('suppliers.view')));

create policy product_suppliers_modify on public.product_suppliers
  for all to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('suppliers.manage')))
  with check (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('suppliers.manage')));
