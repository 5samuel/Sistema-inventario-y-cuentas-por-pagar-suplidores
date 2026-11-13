-- ============================================================================
-- MotechicoFarms — Migración 0011: Motor transaccional de inventario
--
-- apply_inventory_movement() es la ÚNICA vía para mover stock. Garantiza:
--   • Atomicidad: Kardex + balance en la misma transacción.
--   • Concurrencia segura: bloquea la fila de balance (FOR UPDATE).
--   • Costo promedio ponderado recalculado en cada entrada.
--   • No permite existencias negativas (salvo salidas validadas previamente).
--   • Trazabilidad completa (existencia anterior/posterior, documento origen).
--
-- Los módulos de negocio (ajustes, conteo, transferencias, recepciones,
-- despachos) NO tocan inventory_balances ni inventory_movements directamente:
-- llaman a esta función.
-- ============================================================================

create or replace function public.apply_inventory_movement(
  p_company_id      uuid,
  p_product_id      uuid,
  p_warehouse_id    uuid,
  p_direction       public.movement_direction,
  p_movement_type   public.movement_type,
  p_quantity        numeric,
  p_unit_cost       numeric default 0,
  p_source_document text default null,
  p_source_id       uuid default null,
  p_document_number text default null,
  p_notes           text default null,
  p_user_id         uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_balance      public.inventory_balances%rowtype;
  v_before       numeric(18,4);
  v_after        numeric(18,4);
  v_new_avg      numeric(18,4);
  v_movement_id  uuid;
  v_tracks_inv   boolean;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'La cantidad debe ser mayor que cero.' using errcode = '22003';
  end if;

  -- El producto debe controlar inventario y pertenecer a la empresa.
  select tracks_inventory into v_tracks_inv
  from public.products
  where id = p_product_id and company_id = p_company_id;

  if not found then
    raise exception 'Producto inexistente o de otra empresa.' using errcode = '23503';
  end if;
  if not v_tracks_inv then
    raise exception 'El producto no controla inventario.' using errcode = '22023';
  end if;

  -- Bloquea (o crea) la fila de balance para este producto+almacén.
  select * into v_balance
  from public.inventory_balances
  where product_id = p_product_id and warehouse_id = p_warehouse_id
  for update;

  if not found then
    insert into public.inventory_balances
      (company_id, product_id, warehouse_id, quantity, reserved, average_cost)
    values (p_company_id, p_product_id, p_warehouse_id, 0, 0, 0)
    returning * into v_balance;
  end if;

  v_before := v_balance.quantity;

  if p_direction = 'in' then
    v_after := v_before + p_quantity;
    -- Costo promedio ponderado: solo si el nuevo costo es informado (> 0).
    if p_unit_cost > 0 then
      v_new_avg := round(
        ((v_before * v_balance.average_cost) + (p_quantity * p_unit_cost))
        / nullif(v_after, 0), 4
      );
    else
      v_new_avg := v_balance.average_cost;
    end if;
  else
    -- Salida: valida disponibilidad (no negativo).
    if v_before - v_balance.reserved < p_quantity then
      raise exception
        'Inventario insuficiente. Disponible: %, solicitado: %',
        (v_before - v_balance.reserved), p_quantity
        using errcode = 'P0001';
    end if;
    v_after := v_before - p_quantity;
    v_new_avg := v_balance.average_cost; -- la salida no cambia el costo promedio
  end if;

  -- Escribe el Kardex (inmutable).
  insert into public.inventory_movements (
    company_id, product_id, warehouse_id, direction, movement_type,
    quantity, balance_before, balance_after, unit_cost, total_cost,
    source_document, source_id, document_number, notes, created_by
  ) values (
    p_company_id, p_product_id, p_warehouse_id, p_direction, p_movement_type,
    p_quantity, v_before, v_after,
    coalesce(p_unit_cost, 0), coalesce(p_unit_cost, 0) * p_quantity,
    p_source_document, p_source_id, p_document_number, p_notes, p_user_id
  )
  returning id into v_movement_id;

  -- Actualiza el balance (cache derivado).
  update public.inventory_balances
    set quantity = v_after,
        average_cost = v_new_avg,
        updated_at = now()
    where id = v_balance.id;

  -- Refleja el último costo/promedio en la ficha del producto en entradas.
  if p_direction = 'in' and p_unit_cost > 0 then
    update public.products
      set last_cost = p_unit_cost,
          average_cost = v_new_avg,
          updated_at = now()
      where id = p_product_id;
  end if;

  return v_movement_id;
end;
$$;

grant execute on function public.apply_inventory_movement(
  uuid, uuid, uuid, public.movement_direction, public.movement_type,
  numeric, numeric, text, uuid, text, text, uuid
) to authenticated;
