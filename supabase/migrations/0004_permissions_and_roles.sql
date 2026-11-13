-- ============================================================================
-- MotechicoFarms — Migración 0004: Catálogo de permisos y roles de sistema
-- Los permisos son globales. Los roles de sistema (company_id null) definen
-- los perfiles iniciales descritos en la sección 6 del prompt maestro.
-- ============================================================================

-- ─── Catálogo de permisos ───────────────────────────────────────────────────
insert into public.permissions (code, module, description) values
  -- Almacén
  ('products.view',            'Almacén',        'Ver productos'),
  ('products.manage',          'Almacén',        'Crear y editar productos'),
  ('inventory.view',           'Almacén',        'Consultar inventario y Kardex'),
  ('warehouses.view',          'Almacén',        'Ver almacenes'),
  ('warehouses.manage',        'Almacén',        'Crear y editar almacenes'),
  ('transfers.view',           'Almacén',        'Ver transferencias'),
  ('transfers.manage',         'Almacén',        'Crear y procesar transferencias'),
  ('adjustments.view',         'Almacén',        'Ver ajustes de inventario'),
  ('adjustments.manage',       'Almacén',        'Crear y aprobar ajustes'),
  ('stock_counts.view',        'Almacén',        'Ver conteos físicos'),
  ('stock_counts.manage',      'Almacén',        'Crear y procesar conteos'),
  -- Compras
  ('purchase_requests.view',   'Compras',        'Ver solicitudes de compra'),
  ('purchase_requests.manage', 'Compras',        'Crear y aprobar solicitudes'),
  ('purchase_orders.view',     'Compras',        'Ver órdenes de compra'),
  ('purchase_orders.manage',   'Compras',        'Crear y aprobar órdenes'),
  ('goods_receipts.view',      'Compras',        'Ver recepciones'),
  ('goods_receipts.manage',    'Compras',        'Registrar recepciones'),
  ('suppliers.view',           'Compras',        'Ver suplidores'),
  ('suppliers.manage',         'Compras',        'Crear y editar suplidores'),
  -- Despacho
  ('dispatch_orders.view',     'Despacho',       'Ver pedidos de despacho'),
  ('dispatch_orders.manage',   'Despacho',       'Crear y aprobar pedidos'),
  ('delivery_notes.view',      'Despacho',       'Ver conduces'),
  ('delivery_notes.manage',    'Despacho',       'Generar y procesar conduces'),
  ('dispatches.view',          'Despacho',       'Ver despachos'),
  ('dispatches.manage',        'Despacho',       'Confirmar despachos'),
  -- Cuentas por pagar
  ('supplier_invoices.view',   'Cuentas por Pagar', 'Ver facturas de suplidores'),
  ('supplier_invoices.manage', 'Cuentas por Pagar', 'Registrar facturas'),
  ('supplier_payments.view',   'Cuentas por Pagar', 'Ver pagos'),
  ('supplier_payments.manage', 'Cuentas por Pagar', 'Registrar y aplicar pagos'),
  -- Reportes
  ('reports.view',             'Reportes',       'Ver reportes analíticos'),
  -- Seguridad
  ('users.view',               'Seguridad',      'Ver usuarios'),
  ('users.manage',             'Seguridad',      'Gestionar usuarios'),
  ('roles.view',               'Seguridad',      'Ver roles y permisos'),
  ('roles.manage',             'Seguridad',      'Gestionar roles y permisos'),
  ('audit.view',               'Seguridad',      'Ver auditoría'),
  -- Configuración
  ('settings.view',            'Configuración',  'Ver configuración'),
  ('settings.manage',          'Configuración',  'Gestionar configuración'),
  ('backups.view',             'Configuración',  'Ver copias de seguridad'),
  ('backups.manage',           'Configuración',  'Ejecutar copias de seguridad')
on conflict (code) do nothing;

-- ─── Roles de sistema ───────────────────────────────────────────────────────
insert into public.roles (code, name, description, is_system, company_id) values
  ('admin',      'Administrador',        'Acceso completo al sistema.',              true, null),
  ('compras',    'Compras',              'Gestión de compras y suplidores.',         true, null),
  ('recepcion',  'Recepción de Mercancía','Recepción de órdenes y conteos.',         true, null),
  ('despacho',   'Despacho',             'Pedidos, conduces y despachos.',           true, null),
  ('cxp',        'Cuentas por Pagar',    'Facturas, pagos y estado de cuenta.',      true, null),
  ('consulta',   'Consulta',             'Solo lectura de dashboard e inventario.',  true, null)
on conflict (company_id, code) do nothing;

-- ─── Asignación de permisos a roles de sistema ──────────────────────────────
-- Nota: el rol admin no necesita filas en role_permissions porque
-- has_permission() e is_admin() le conceden todo. Se deja explícito el resto.

-- Helper local: asignar por lista de codes.
do $$
declare
  v_role_id uuid;
begin
  -- COMPRAS
  select id into v_role_id from public.roles where code = 'compras' and company_id is null;
  insert into public.role_permissions (role_id, permission_id)
  select v_role_id, p.id from public.permissions p
  where p.code in (
    'purchase_requests.view','purchase_requests.manage',
    'purchase_orders.view','purchase_orders.manage',
    'suppliers.view','suppliers.manage',
    'inventory.view','products.view','reports.view'
  )
  on conflict do nothing;

  -- RECEPCIÓN
  select id into v_role_id from public.roles where code = 'recepcion' and company_id is null;
  insert into public.role_permissions (role_id, permission_id)
  select v_role_id, p.id from public.permissions p
  where p.code in (
    'purchase_orders.view','goods_receipts.view','goods_receipts.manage',
    'inventory.view','products.view','transfers.view',
    'stock_counts.view','stock_counts.manage','reports.view'
  )
  on conflict do nothing;

  -- DESPACHO
  select id into v_role_id from public.roles where code = 'despacho' and company_id is null;
  insert into public.role_permissions (role_id, permission_id)
  select v_role_id, p.id from public.permissions p
  where p.code in (
    'dispatch_orders.view','dispatch_orders.manage',
    'delivery_notes.view','delivery_notes.manage',
    'dispatches.view','dispatches.manage',
    'inventory.view','products.view','reports.view'
  )
  on conflict do nothing;

  -- CUENTAS POR PAGAR
  select id into v_role_id from public.roles where code = 'cxp' and company_id is null;
  insert into public.role_permissions (role_id, permission_id)
  select v_role_id, p.id from public.permissions p
  where p.code in (
    'supplier_invoices.view','supplier_invoices.manage',
    'supplier_payments.view','supplier_payments.manage',
    'suppliers.view','reports.view'
  )
  on conflict do nothing;

  -- CONSULTA
  select id into v_role_id from public.roles where code = 'consulta' and company_id is null;
  insert into public.role_permissions (role_id, permission_id)
  select v_role_id, p.id from public.permissions p
  where p.code in (
    'inventory.view','products.view','reports.view'
  )
  on conflict do nothing;
end$$;
