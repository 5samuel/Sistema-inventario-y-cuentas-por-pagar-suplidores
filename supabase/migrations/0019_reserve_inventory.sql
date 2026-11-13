-- ============================================================================
-- MotechicoFarms — Migración 0019: Reserva de inventario (Fase 5)
--
-- Reservar aparta stock disponible (incrementa reserved) sin bajar quantity ni
-- generar movimiento en el Kardex. El despacho posterior descuenta quantity y
-- libera la reserva. Esto permite comprometer stock a un pedido aprobado sin
-- que otro pedido lo tome (available = quantity - reserved).
--
-- Ambas funciones bloquean la fila de balance (FOR UPDATE) para ser seguras
-- ante concurrencia.
-- ============================================================================

-- ────────────────────────────────────────────────────────────────────────────
-- reserve_inventory: aparta p_quantity del stock disponible. Falla si no hay
-- suficiente disponible (quantity - reserved).
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.reserve_inventory(
  p_company_id   uuid,
  p_product_id   uuid,
  p_warehouse_id uuid,
  p_quantity     numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance   public.inventory_balances%rowtype;
  v_available numeric(18,4);
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La cantidad a reservar debe ser mayor que cero.' using errcode = '22003';
  end if;

  select * into v_balance
  from public.inventory_balances
  where product_id = p_product_id and warehouse_id = p_warehouse_id
  for update;

  if not found then
    raise exception 'No hay existencia de este producto en el almacén.' using errcode = 'P0001';
  end if;

  v_available := v_balance.quantity - v_balance.reserved;
  if v_available < p_quantity then
    raise exception
      'Stock disponible insuficiente para reservar. Disponible: %, solicitado: %',
      v_available, p_quantity
      using errcode = 'P0001';
  end if;

  update public.inventory_balances
    set reserved = reserved + p_quantity, updated_at = now()
    where id = v_balance.id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- release_inventory: libera una reserva previa (baja reserved). No baja de 0.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.release_inventory(
  p_product_id   uuid,
  p_warehouse_id uuid,
  p_quantity     numeric
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance public.inventory_balances%rowtype;
begin
  if p_quantity is null or p_quantity <= 0 then
    return;
  end if;

  select * into v_balance
  from public.inventory_balances
  where product_id = p_product_id and warehouse_id = p_warehouse_id
  for update;

  if not found then
    return; -- nada que liberar
  end if;

  update public.inventory_balances
    set reserved = greatest(0, reserved - p_quantity), updated_at = now()
    where id = v_balance.id;
end;
$$;

grant execute on function public.reserve_inventory(uuid, uuid, uuid, numeric) to authenticated;
grant execute on function public.release_inventory(uuid, uuid, numeric) to authenticated;
