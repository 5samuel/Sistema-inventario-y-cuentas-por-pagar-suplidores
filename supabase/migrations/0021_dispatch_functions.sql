-- ============================================================================
-- MotechicoFarms — Migración 0021: Funciones transaccionales de despacho
-- approve_dispatch_order (reserva), confirm_dispatch (descuenta + conduce),
-- process_return (reingresa). Todas atómicas y validan empresa/permiso/estado.
-- ============================================================================

-- ────────────────────────────────────────────────────────────────────────────
-- approve_dispatch_order: aprueba un pedido y RESERVA el stock de cada línea.
-- Si algún producto no tiene disponible suficiente, falla y no reserva nada.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.approve_dispatch_order(p_dispatch_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_do    public.dispatch_orders%rowtype;
  v_line  public.dispatch_order_lines%rowtype;
  v_lines int;
begin
  select * into v_do from public.dispatch_orders where id = p_dispatch_id for update;
  if not found then
    raise exception 'Pedido de despacho inexistente.' using errcode = 'P0002';
  end if;
  if v_do.company_id <> public.current_company_id()
     or not public.has_permission('dispatch_orders.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_do.status not in ('draft', 'pending_approval') then
    raise exception 'El pedido no está pendiente de aprobación (actual: %).', v_do.status
      using errcode = 'P0001';
  end if;

  select count(*) into v_lines from public.dispatch_order_lines where dispatch_id = p_dispatch_id;
  if v_lines = 0 then
    raise exception 'No se puede aprobar un pedido sin líneas.' using errcode = 'P0001';
  end if;

  -- Reserva cada línea (falla en bloque si algo no alcanza).
  for v_line in
    select * from public.dispatch_order_lines where dispatch_id = p_dispatch_id
  loop
    perform public.reserve_inventory(
      v_do.company_id, v_line.product_id, v_do.warehouse_id, v_line.quantity
    );
  end loop;

  update public.dispatch_orders
    set status = 'approved', approved_by = auth.uid(), approved_at = now()
    where id = p_dispatch_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- confirm_dispatch: confirma la salida física. Por cada línea:
--   • Libera la reserva (release_inventory).
--   • Descuenta el stock real (apply_inventory_movement tipo 'dispatch').
--   • Registra dispatched_qty.
-- Genera el conduce (delivery_note) con los datos de transporte y deja el
-- pedido en 'dispatched'. Todo atómico.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.confirm_dispatch(
  p_dispatch_id  uuid,
  p_carrier      text default null,
  p_vehicle      text default null,
  p_driver       text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_do      public.dispatch_orders%rowtype;
  v_line    public.dispatch_order_lines%rowtype;
  v_note_id uuid;
  v_docnum  text;
  v_user    uuid := auth.uid();
begin
  select * into v_do from public.dispatch_orders where id = p_dispatch_id for update;
  if not found then
    raise exception 'Pedido de despacho inexistente.' using errcode = 'P0002';
  end if;
  if v_do.company_id <> public.current_company_id()
     or not public.has_permission('dispatch_orders.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_do.status not in ('approved', 'preparing') then
    raise exception 'El pedido debe estar aprobado para despachar (actual: %).', v_do.status
      using errcode = 'P0001';
  end if;

  for v_line in
    select * from public.dispatch_order_lines where dispatch_id = p_dispatch_id
  loop
    -- Libera la reserva de esta línea.
    perform public.release_inventory(v_line.product_id, v_do.warehouse_id, v_line.quantity);

    -- Descuenta el stock real (movimiento de salida en el Kardex).
    perform public.apply_inventory_movement(
      v_do.company_id, v_line.product_id, v_do.warehouse_id,
      'out', 'dispatch', v_line.quantity, 0,
      'dispatch_order', v_do.id, v_do.document_number,
      'Despacho a ' || v_do.customer_name, v_user
    );

    update public.dispatch_order_lines
      set dispatched_qty = v_line.quantity
      where id = v_line.id;
  end loop;

  -- Genera el conduce.
  v_docnum := public.next_document_number(v_do.company_id, 'CON', 'CON');
  insert into public.delivery_notes (
    company_id, document_number, dispatch_id, carrier, vehicle_plate, driver_name, created_by
  ) values (
    v_do.company_id, v_docnum, p_dispatch_id, p_carrier, p_vehicle, p_driver, v_user
  ) returning id into v_note_id;

  update public.dispatch_orders
    set status = 'dispatched', dispatched_at = now()
    where id = p_dispatch_id;

  return v_note_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- mark_delivered: marca un pedido despachado como entregado.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.mark_delivered(p_dispatch_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_do public.dispatch_orders%rowtype;
begin
  select * into v_do from public.dispatch_orders where id = p_dispatch_id for update;
  if not found then
    raise exception 'Pedido inexistente.' using errcode = 'P0002';
  end if;
  if v_do.company_id <> public.current_company_id()
     or not public.has_permission('dispatch_orders.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_do.status <> 'dispatched' then
    raise exception 'Solo se entregan pedidos despachados (actual: %).', v_do.status
      using errcode = 'P0001';
  end if;

  update public.dispatch_orders
    set status = 'delivered', delivered_at = now()
    where id = p_dispatch_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- process_return: confirma una devolución. Por cada línea marcada para
-- reingreso (restock), suma stock vía apply_inventory_movement (adjustment_in).
-- Actualiza returned_qty en la línea del pedido y recalcula el estado del
-- pedido (partially_returned / returned).
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.process_return(p_return_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ret       public.dispatch_returns%rowtype;
  v_line      public.dispatch_return_lines%rowtype;
  v_dl        public.dispatch_order_lines%rowtype;
  v_available numeric(18,4);
  v_user      uuid := auth.uid();
  v_all_ret   boolean;
  v_any_ret   boolean;
begin
  select * into v_ret from public.dispatch_returns where id = p_return_id for update;
  if not found then
    raise exception 'Devolución inexistente.' using errcode = 'P0002';
  end if;
  if v_ret.company_id <> public.current_company_id()
     or not public.has_permission('dispatch_returns.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_ret.status <> 'draft' then
    raise exception 'La devolución ya fue procesada (estado: %).', v_ret.status
      using errcode = 'P0001';
  end if;

  for v_line in
    select * from public.dispatch_return_lines where return_id = p_return_id
  loop
    -- Bloquea la línea del pedido y valida que no se devuelva más de lo despachado.
    select * into v_dl from public.dispatch_order_lines
      where id = v_line.dispatch_line_id for update;
    if not found then
      raise exception 'Línea de pedido inexistente.' using errcode = 'P0002';
    end if;

    v_available := v_dl.dispatched_qty - v_dl.returned_qty;
    if v_line.quantity > v_available then
      raise exception
        'No se puede devolver más de lo despachado. Producto: %, disponible: %, solicitado: %',
        v_line.product_id, v_available, v_line.quantity
        using errcode = 'P0001';
    end if;

    -- Reingresa al inventario solo si restock = true.
    if v_line.restock then
      perform public.apply_inventory_movement(
        v_ret.company_id, v_line.product_id, v_ret.warehouse_id,
        'in', 'adjustment_in', v_line.quantity, v_line.unit_cost,
        'dispatch_return', v_ret.id, v_ret.document_number,
        'Devolución de despacho', v_user
      );
    end if;

    update public.dispatch_order_lines
      set returned_qty = returned_qty + v_line.quantity
      where id = v_line.dispatch_line_id;
  end loop;

  -- Recalcula el estado del pedido según lo devuelto.
  select bool_and(returned_qty >= dispatched_qty), bool_or(returned_qty > 0)
    into v_all_ret, v_any_ret
  from public.dispatch_order_lines
  where dispatch_id = v_ret.dispatch_id and dispatched_qty > 0;

  update public.dispatch_orders
    set status = case
                   when v_all_ret then 'returned'::public.dispatch_status
                   when v_any_ret then 'partially_returned'::public.dispatch_status
                   else status
                 end,
        updated_at = now()
    where id = v_ret.dispatch_id;

  update public.dispatch_returns
    set status = 'confirmed', confirmed_at = now(), processed_by = coalesce(processed_by, v_user)
    where id = p_return_id;
end;
$$;

grant execute on function public.approve_dispatch_order(uuid) to authenticated;
grant execute on function public.confirm_dispatch(uuid, text, text, text) to authenticated;
grant execute on function public.mark_delivered(uuid) to authenticated;
grant execute on function public.process_return(uuid) to authenticated;
