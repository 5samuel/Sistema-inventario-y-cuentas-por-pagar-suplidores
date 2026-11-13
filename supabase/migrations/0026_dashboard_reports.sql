-- ============================================================================
-- MotechicoFarms — Migración 0026: Dashboard y reportes (Fase 7)
-- Funciones de agregación de solo lectura. Todas filtran por empresa del
-- llamante y exigen permiso de lectura, de forma consistente con el resto
-- del sistema. SECURITY DEFINER + current_company_id() + has_permission().
-- ============================================================================

-- ────────────────────────────────────────────────────────────────────────────
-- dashboard_kpis: números de cabecera para el panel principal. Devuelve una
-- sola fila con los indicadores clave de la empresa del llamante.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.dashboard_kpis()
returns table (
  active_products      bigint,
  inventory_value      numeric,
  low_stock_count      bigint,
  out_of_stock_count   bigint,
  pending_po_count     bigint,
  pending_dispatch_count bigint,
  open_invoices_count  bigint,
  payable_balance      numeric,
  overdue_balance      numeric
)
language sql
security definer
set search_path = public
as $$
  select
    -- Productos activos que controlan inventario
    (select count(*) from public.products p
       where p.company_id = public.current_company_id()
         and p.deleted_at is null and p.status = 'active'),
    -- Valor del inventario: sum(quantity * average_cost)
    (select coalesce(sum(b.quantity * b.average_cost), 0) from public.inventory_balances b
       where b.company_id = public.current_company_id()),
    -- Productos bajo mínimo (con existencia > 0 pero <= min_stock)
    (select count(*) from public.inventory_balances b
       join public.products p on p.id = b.product_id
       where b.company_id = public.current_company_id()
         and p.min_stock > 0 and b.quantity > 0 and b.quantity <= p.min_stock),
    -- Productos agotados (con balance registrado en 0)
    (select count(*) from public.inventory_balances b
       where b.company_id = public.current_company_id() and b.quantity <= 0),
    -- Órdenes de compra pendientes de recibir
    (select count(*) from public.purchase_orders o
       where o.company_id = public.current_company_id()
         and o.status in ('approved', 'partially_received')),
    -- Pedidos de despacho pendientes (aprobados o preparando, sin despachar)
    (select count(*) from public.dispatch_orders d
       where d.company_id = public.current_company_id()
         and d.status in ('approved', 'preparing')),
    -- Facturas de suplidores abiertas
    (select count(*) from public.supplier_invoices i
       where i.company_id = public.current_company_id()
         and i.status in ('pending', 'partially_paid')),
    -- Saldo total por pagar
    (select coalesce(sum(i.balance), 0) from public.supplier_invoices i
       where i.company_id = public.current_company_id()
         and i.status in ('pending', 'partially_paid')),
    -- Saldo vencido (due_date < hoy)
    (select coalesce(sum(i.balance), 0) from public.supplier_invoices i
       where i.company_id = public.current_company_id()
         and i.status in ('pending', 'partially_paid')
         and i.due_date is not null and i.due_date < current_date)
  where public.has_permission('inventory.view')
     or public.has_permission('purchase_orders.view')
     or public.has_permission('dispatch_orders.view')
     or public.has_permission('supplier_invoices.view')
     or public.is_admin();
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- report_inventory_valuation: valorización de inventario por producto/almacén.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.report_inventory_valuation(p_warehouse_id uuid default null)
returns table (
  product_id     uuid,
  product_code   text,
  product_name   text,
  warehouse_name text,
  quantity       numeric,
  average_cost   numeric,
  total_value    numeric
)
language sql
security definer
set search_path = public
as $$
  select
    b.product_id, p.internal_code, p.name, w.name,
    b.quantity, b.average_cost, round(b.quantity * b.average_cost, 2)
  from public.inventory_balances b
  join public.products p on p.id = b.product_id
  join public.warehouses w on w.id = b.warehouse_id
  where b.company_id = public.current_company_id()
    and public.has_permission('inventory.view')
    and (p_warehouse_id is null or b.warehouse_id = p_warehouse_id)
    and b.quantity > 0
  order by (b.quantity * b.average_cost) desc;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- report_low_stock: productos en o por debajo del mínimo (incluye agotados).
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.report_low_stock()
returns table (
  product_id     uuid,
  product_code   text,
  product_name   text,
  warehouse_name text,
  quantity       numeric,
  min_stock      numeric,
  reorder_point  numeric,
  deficit        numeric
)
language sql
security definer
set search_path = public
as $$
  select
    b.product_id, p.internal_code, p.name, w.name,
    b.quantity, p.min_stock, p.reorder_point,
    greatest(p.min_stock - b.quantity, 0)
  from public.inventory_balances b
  join public.products p on p.id = b.product_id
  join public.warehouses w on w.id = b.warehouse_id
  where b.company_id = public.current_company_id()
    and public.has_permission('inventory.view')
    and p.min_stock > 0 and b.quantity <= p.min_stock
  order by (p.min_stock - b.quantity) desc;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- report_ap_aging: antigüedad de cuentas por pagar en tramos (buckets).
-- Devuelve una fila con el saldo por tramo de días de vencimiento.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.report_ap_aging()
returns table (
  bucket_current   numeric,   -- por vencer (due_date >= hoy o sin fecha)
  bucket_1_30      numeric,   -- 1-30 días vencido
  bucket_31_60     numeric,   -- 31-60 días
  bucket_61_90     numeric,   -- 61-90 días
  bucket_over_90   numeric    -- más de 90 días
)
language sql
security definer
set search_path = public
as $$
  select
    coalesce(sum(balance) filter (where due_date is null or due_date >= current_date), 0),
    coalesce(sum(balance) filter (where due_date < current_date and current_date - due_date between 1 and 30), 0),
    coalesce(sum(balance) filter (where current_date - due_date between 31 and 60), 0),
    coalesce(sum(balance) filter (where current_date - due_date between 61 and 90), 0),
    coalesce(sum(balance) filter (where current_date - due_date > 90), 0)
  from public.supplier_invoices
  where company_id = public.current_company_id()
    and public.has_permission('supplier_invoices.view')
    and status in ('pending', 'partially_paid');
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- report_purchases_by_month: total de compras (OC aprobadas+) por mes, últimos
-- 12 meses. Útil para gráfico de tendencia.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.report_purchases_by_month()
returns table (
  month       date,
  order_count bigint,
  total       numeric
)
language sql
security definer
set search_path = public
as $$
  select
    date_trunc('month', o.created_at)::date as month,
    count(*),
    coalesce(sum(o.total), 0)
  from public.purchase_orders o
  where o.company_id = public.current_company_id()
    and public.has_permission('purchase_orders.view')
    and o.status not in ('draft', 'cancelled', 'rejected')
    and o.created_at >= date_trunc('month', current_date) - interval '11 months'
  group by 1
  order by 1;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- report_top_products: productos con mayor movimiento de salida (dispatch +
-- transfer_out + adjustment_out) en un rango de días.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.report_top_products(p_days int default 30)
returns table (
  product_id    uuid,
  product_code  text,
  product_name  text,
  out_quantity  numeric,
  movement_count bigint
)
language sql
security definer
set search_path = public
as $$
  select
    m.product_id, p.internal_code, p.name,
    coalesce(sum(m.quantity), 0), count(*)
  from public.inventory_movements m
  join public.products p on p.id = m.product_id
  where m.company_id = public.current_company_id()
    and public.has_permission('inventory.view')
    and m.direction = 'out'
    and m.created_at >= current_date - make_interval(days => p_days)
  group by m.product_id, p.internal_code, p.name
  order by sum(m.quantity) desc
  limit 10;
$$;

grant execute on function public.dashboard_kpis() to authenticated;
grant execute on function public.report_inventory_valuation(uuid) to authenticated;
grant execute on function public.report_low_stock() to authenticated;
grant execute on function public.report_ap_aging() to authenticated;
grant execute on function public.report_purchases_by_month() to authenticated;
grant execute on function public.report_top_products(int) to authenticated;
