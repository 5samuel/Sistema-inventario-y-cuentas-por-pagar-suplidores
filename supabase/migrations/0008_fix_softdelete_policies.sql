-- ============================================================================
-- MotechicoFarms — Migración 0008: Corrección de políticas de borrado lógico
--
-- Problema: las políticas de modificación se definieron como FOR ALL, que
-- incluye SELECT. PostgreSQL combina políticas permisivas del mismo comando
-- con OR, de modo que la política de modificación (sin filtro deleted_at)
-- dejaba ver en SELECT los registros con borrado lógico, anulando el filtro
-- `deleted_at is null` de la política de lectura.
--
-- Solución: separar las políticas de modificación por comando
-- (INSERT / UPDATE / DELETE) para que el SELECT quede gobernado únicamente
-- por su propia política. Aplica a las tablas con borrado lógico.
-- ============================================================================

-- ─── Productos ──────────────────────────────────────────────────────────────
drop policy if exists products_modify on public.products;

create policy products_insert on public.products
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('products.manage'));

create policy products_update on public.products
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('products.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('products.manage'));

create policy products_delete on public.products
  for delete to authenticated
  using (company_id = public.current_company_id() and public.has_permission('products.manage'));

-- ─── Suplidores ─────────────────────────────────────────────────────────────
drop policy if exists suppliers_modify on public.suppliers;

create policy suppliers_insert on public.suppliers
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('suppliers.manage'));

create policy suppliers_update on public.suppliers
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('suppliers.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('suppliers.manage'));

create policy suppliers_delete on public.suppliers
  for delete to authenticated
  using (company_id = public.current_company_id() and public.has_permission('suppliers.manage'));

-- ─── Almacenes ──────────────────────────────────────────────────────────────
drop policy if exists warehouses_modify on public.warehouses;

create policy warehouses_insert on public.warehouses
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('warehouses.manage'));

create policy warehouses_update on public.warehouses
  for update to authenticated
  using (company_id = public.current_company_id() and public.has_permission('warehouses.manage'))
  with check (company_id = public.current_company_id() and public.has_permission('warehouses.manage'));

create policy warehouses_delete on public.warehouses
  for delete to authenticated
  using (company_id = public.current_company_id() and public.has_permission('warehouses.manage'));

-- ─── Categorías ─────────────────────────────────────────────────────────────
drop policy if exists categories_modify on public.categories;

create policy categories_insert on public.categories
  for insert to authenticated
  with check (company_id = public.current_company_id()
              and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

create policy categories_update on public.categories
  for update to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')))
  with check (company_id = public.current_company_id()
              and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

create policy categories_delete on public.categories
  for delete to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

-- ─── Marcas ─────────────────────────────────────────────────────────────────
drop policy if exists brands_modify on public.brands;

create policy brands_insert on public.brands
  for insert to authenticated
  with check (company_id = public.current_company_id()
              and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

create policy brands_update on public.brands
  for update to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')))
  with check (company_id = public.current_company_id()
              and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

create policy brands_delete on public.brands
  for delete to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

-- ─── Unidades de medida ─────────────────────────────────────────────────────
drop policy if exists uom_modify on public.units_of_measure;

create policy uom_insert on public.units_of_measure
  for insert to authenticated
  with check (company_id = public.current_company_id()
              and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

create policy uom_update on public.units_of_measure
  for update to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')))
  with check (company_id = public.current_company_id()
              and (public.has_permission('products.manage') or public.has_permission('settings.manage')));

create policy uom_delete on public.units_of_measure
  for delete to authenticated
  using (company_id = public.current_company_id()
         and (public.has_permission('products.manage') or public.has_permission('settings.manage')));
