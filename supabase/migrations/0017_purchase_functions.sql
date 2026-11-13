-- ============================================================================
-- MotechicoFarms — Migración 0017: Funciones transaccionales de compras
-- convert_request_to_order, approve_purchase_order, confirm_receipt.
-- confirm_receipt es la que conecta compras con el motor de inventario.
-- ============================================================================

-- ────────────────────────────────────────────────────────────────────────────
-- convert_request_to_order: crea una OC en borrador desde una solicitud
-- aprobada, copiando sus líneas. Marca la solicitud como 'converted'.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.convert_request_to_order(
  p_request_id  uuid,
  p_supplier_id uuid,
  p_warehouse_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req    public.purchase_requests%rowtype;
  v_line   public.purchase_request_lines%rowtype;
  v_order_id uuid;
  v_docnum text;
  v_user   uuid := auth.uid();
  v_price  numeric(18,4);
begin
  select * into v_req from public.purchase_requests where id = p_request_id for update;
  if not found then
    raise exception 'Solicitud inexistente.' using errcode = 'P0002';
  end if;
  if v_req.company_id <> public.current_company_id()
     or not public.has_permission('purchase_orders.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_req.status <> 'approved' then
    raise exception 'Solo se convierten solicitudes aprobadas (actual: %).', v_req.status
      using errcode = 'P0001';
  end if;

  v_docnum := public.next_document_number(v_req.company_id, 'OC', 'OC');

  insert into public.purchase_orders (
    company_id, document_number, supplier_id, warehouse_id, request_id,
    status, requested_by
  ) values (
    v_req.company_id, v_docnum, p_supplier_id, p_warehouse_id, p_request_id,
    'draft', v_user
  ) returning id into v_order_id;

  for v_line in
    select * from public.purchase_request_lines where request_id = p_request_id
  loop
    -- Precio sugerido: último costo del producto (editable luego en la OC).
    select coalesce(last_cost, 0) into v_price from public.products where id = v_line.product_id;
    insert into public.purchase_order_lines (
      company_id, order_id, product_id, quantity, unit_price, line_total
    ) values (
      v_req.company_id, v_order_id, v_line.product_id, v_line.quantity,
      v_price, v_line.quantity * v_price
    );
  end loop;

  -- Recalcula totales de la OC.
  perform public.recalc_purchase_order_totals(v_order_id);

  update public.purchase_requests
    set status = 'converted', updated_at = now()
    where id = p_request_id;

  return v_order_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- recalc_purchase_order_totals: recalcula subtotal, descuentos, impuestos y
-- total desde las líneas. Se llama tras editar líneas.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.recalc_purchase_order_totals(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_subtotal numeric(18,4);
  v_discount numeric(18,4);
  v_tax      numeric(18,4);
begin
  -- Actualiza line_total por línea: (qty*price - discount) + impuesto.
  update public.purchase_order_lines
    set line_total = round(
      (quantity * unit_price - discount)
      + ((quantity * unit_price - discount) * tax_rate / 100), 4)
    where order_id = p_order_id;

  select
    coalesce(sum(quantity * unit_price), 0),
    coalesce(sum(discount), 0),
    coalesce(sum((quantity * unit_price - discount) * tax_rate / 100), 0)
    into v_subtotal, v_discount, v_tax
  from public.purchase_order_lines
  where order_id = p_order_id;

  update public.purchase_orders
    set subtotal = v_subtotal,
        discount_total = v_discount,
        tax_total = v_tax,
        total = v_subtotal - v_discount + v_tax,
        updated_at = now()
    where id = p_order_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- approve_purchase_order: valida y aprueba una OC (de pending_approval).
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.approve_purchase_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po public.purchase_orders%rowtype;
  v_lines int;
begin
  select * into v_po from public.purchase_orders where id = p_order_id for update;
  if not found then
    raise exception 'Orden inexistente.' using errcode = 'P0002';
  end if;
  if v_po.company_id <> public.current_company_id()
     or not public.has_permission('purchase_orders.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_po.status not in ('draft', 'pending_approval') then
    raise exception 'La orden no está pendiente de aprobación (actual: %).', v_po.status
      using errcode = 'P0001';
  end if;

  select count(*) into v_lines from public.purchase_order_lines where order_id = p_order_id;
  if v_lines = 0 then
    raise exception 'No se puede aprobar una orden sin líneas.' using errcode = 'P0001';
  end if;

  update public.purchase_orders
    set status = 'approved', approved_by = auth.uid(), approved_at = now()
    where id = p_order_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- confirm_receipt: EL corazón de la Fase 4. Confirma una recepción en borrador:
--   • Valida que no se reciba más de lo pendiente por línea de OC.
--   • Mueve el inventario (apply_inventory_movement, tipo 'receipt') por las
--     cantidades recibidas (los dañados NO entran).
--   • Actualiza received_qty en las líneas de la OC.
--   • Recalcula el estado de la OC (partially_received / received).
--   • Marca la recepción como confirmada.
-- Todo atómico: si algo falla, se revierte por completo.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.confirm_receipt(p_receipt_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gr        public.goods_receipts%rowtype;
  v_line      public.goods_receipt_lines%rowtype;
  v_ol        public.purchase_order_lines%rowtype;
  v_pending   numeric(18,4);
  v_user      uuid := auth.uid();
  v_all_recv  boolean;
begin
  select * into v_gr from public.goods_receipts where id = p_receipt_id for update;
  if not found then
    raise exception 'Recepción inexistente.' using errcode = 'P0002';
  end if;
  if v_gr.company_id <> public.current_company_id()
     or not public.has_permission('goods_receipts.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_gr.status <> 'draft' then
    raise exception 'La recepción ya fue procesada (estado: %).', v_gr.status
      using errcode = 'P0001';
  end if;

  for v_line in
    select * from public.goods_receipt_lines where receipt_id = p_receipt_id
  loop
    -- Bloquea la línea de OC y valida cantidad pendiente.
    select * into v_ol from public.purchase_order_lines
      where id = v_line.order_line_id for update;
    if not found then
      raise exception 'Línea de orden inexistente.' using errcode = 'P0002';
    end if;

    v_pending := v_ol.quantity - v_ol.received_qty;
    if v_line.received_qty > v_pending then
      raise exception
        'No se puede recibir más de lo pendiente. Producto: %, pendiente: %, recibido: %',
        v_line.product_id, v_pending, v_line.received_qty
        using errcode = 'P0001';
    end if;

    -- Mueve inventario solo por lo recibido en buen estado (dañado no entra).
    if v_line.received_qty > 0 then
      perform public.apply_inventory_movement(
        v_gr.company_id, v_line.product_id, v_gr.warehouse_id,
        'in', 'receipt', v_line.received_qty, v_line.unit_cost,
        'goods_receipt', v_gr.id, v_gr.document_number,
        'Recepción de compra', v_user
      );

      -- Actualiza cantidad recibida en la línea de OC.
      update public.purchase_order_lines
        set received_qty = received_qty + v_line.received_qty
        where id = v_line.order_line_id;
    end if;
  end loop;

  -- Recalcula estado de la OC: ¿todas las líneas completamente recibidas?
  select bool_and(received_qty >= quantity) into v_all_recv
  from public.purchase_order_lines where order_id = v_gr.order_id;

  update public.purchase_orders
    set status = case when v_all_recv then 'received'::public.purchase_order_status
                      else 'partially_received'::public.purchase_order_status end,
        updated_at = now()
    where id = v_gr.order_id;

  update public.goods_receipts
    set status = 'confirmed', confirmed_at = now(), received_by = coalesce(received_by, v_user)
    where id = p_receipt_id;
end;
$$;

grant execute on function public.convert_request_to_order(uuid, uuid, uuid) to authenticated;
grant execute on function public.recalc_purchase_order_totals(uuid) to authenticated;
grant execute on function public.approve_purchase_order(uuid) to authenticated;
grant execute on function public.confirm_receipt(uuid) to authenticated;
