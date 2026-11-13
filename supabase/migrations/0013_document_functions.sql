-- ============================================================================
-- MotechicoFarms — Migración 0013: Funciones transaccionales de documentos
-- Aplican ajustes, conteos y transferencias moviendo stock de forma atómica.
-- Todas validan empresa, permiso y estado antes de tocar el inventario.
-- ============================================================================

-- ────────────────────────────────────────────────────────────────────────────
-- apply_adjustment: aplica un ajuste aprobado. Cada línea genera un movimiento
-- de entrada o salida según el tipo de ajuste. Atómico: si una línea falla
-- (p. ej. stock insuficiente), se revierte todo.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.apply_adjustment(p_adjustment_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_adj    public.inventory_adjustments%rowtype;
  v_line   public.inventory_adjustment_lines%rowtype;
  v_dir    public.movement_direction;
  v_mtype  public.movement_type;
  v_user   uuid := auth.uid();
begin
  select * into v_adj from public.inventory_adjustments
    where id = p_adjustment_id for update;
  if not found then
    raise exception 'Ajuste inexistente.' using errcode = 'P0002';
  end if;
  if v_adj.company_id <> public.current_company_id() then
    raise exception 'Ajuste de otra empresa.' using errcode = '42501';
  end if;
  if not public.has_permission('adjustments.manage') then
    raise exception 'Sin permiso para aplicar ajustes.' using errcode = '42501';
  end if;
  if v_adj.status <> 'approved' then
    raise exception 'Solo se aplican ajustes aprobados (estado actual: %).', v_adj.status
      using errcode = 'P0001';
  end if;

  -- Dirección según el tipo de ajuste.
  if v_adj.adjustment_type in ('entry') then
    v_dir := 'in'; v_mtype := 'adjustment_in';
  else
    v_dir := 'out'; v_mtype := 'adjustment_out';
  end if;

  for v_line in
    select * from public.inventory_adjustment_lines where adjustment_id = p_adjustment_id
  loop
    perform public.apply_inventory_movement(
      v_adj.company_id, v_line.product_id, v_adj.warehouse_id,
      v_dir, v_mtype, v_line.quantity, v_line.unit_cost,
      'adjustment', v_adj.id, v_adj.document_number,
      v_adj.reason, v_user
    );
  end loop;

  update public.inventory_adjustments
    set status = 'applied', applied_at = now(), approved_by = coalesce(approved_by, v_user)
    where id = p_adjustment_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- start_stock_count: congela el stock teórico en las líneas al iniciar el conteo.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.start_stock_count(p_count_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count public.stock_counts%rowtype;
begin
  select * into v_count from public.stock_counts where id = p_count_id for update;
  if not found then
    raise exception 'Conteo inexistente.' using errcode = 'P0002';
  end if;
  if v_count.company_id <> public.current_company_id()
     or not public.has_permission('stock_counts.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_count.status <> 'scheduled' then
    raise exception 'El conteo debe estar programado (actual: %).', v_count.status
      using errcode = 'P0001';
  end if;

  -- Congela stock teórico desde el balance actual.
  update public.stock_count_lines scl
    set theoretical_qty = coalesce(b.quantity, 0)
    from public.inventory_balances b
    where scl.stock_count_id = p_count_id
      and b.product_id = scl.product_id
      and b.warehouse_id = v_count.warehouse_id;

  update public.stock_counts set status = 'in_progress' where id = p_count_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- finish_stock_count: finaliza el conteo y genera un ajuste automático por las
-- diferencias (si las hay), que queda 'applied' de inmediato.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.finish_stock_count(p_count_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count   public.stock_counts%rowtype;
  v_line    public.stock_count_lines%rowtype;
  v_adj_id  uuid;
  v_docnum  text;
  v_user    uuid := auth.uid();
  v_has_diff boolean := false;
  v_dir     public.movement_direction;
begin
  select * into v_count from public.stock_counts where id = p_count_id for update;
  if not found then
    raise exception 'Conteo inexistente.' using errcode = 'P0002';
  end if;
  if v_count.company_id <> public.current_company_id()
     or not public.has_permission('stock_counts.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_count.status not in ('in_progress', 'pending_review') then
    raise exception 'El conteo no está en un estado finalizable (actual: %).', v_count.status
      using errcode = 'P0001';
  end if;

  -- ¿Hay diferencias?
  select exists (
    select 1 from public.stock_count_lines
    where stock_count_id = p_count_id and counted_qty is not null and difference <> 0
  ) into v_has_diff;

  if v_has_diff then
    v_docnum := public.next_document_number(v_count.company_id, 'ADJ', 'ADJ');
    insert into public.inventory_adjustments (
      company_id, warehouse_id, document_number, adjustment_type,
      status, reason, reference, requested_by, approved_by, applied_at
    ) values (
      v_count.company_id, v_count.warehouse_id, v_docnum, 'count_difference',
      'applied', 'Ajuste por diferencias de conteo físico',
      v_count.document_number, v_user, v_user, now()
    ) returning id into v_adj_id;

    for v_line in
      select * from public.stock_count_lines
      where stock_count_id = p_count_id and counted_qty is not null and difference <> 0
    loop
      -- diferencia > 0 → sobrante (entrada). < 0 → faltante (salida).
      if v_line.difference > 0 then v_dir := 'in'; else v_dir := 'out'; end if;

      insert into public.inventory_adjustment_lines
        (company_id, adjustment_id, product_id, quantity, notes)
      values (v_count.company_id, v_adj_id, v_line.product_id, abs(v_line.difference),
              'Diferencia de conteo');

      perform public.apply_inventory_movement(
        v_count.company_id, v_line.product_id, v_count.warehouse_id,
        v_dir, 'count_adjustment', abs(v_line.difference), 0,
        'stock_count', p_count_id, v_docnum,
        'Ajuste por conteo físico', v_user
      );
    end loop;
  end if;

  update public.stock_counts
    set status = 'finished', finished_at = now(), finished_by = v_user
    where id = p_count_id;

  return v_adj_id;  -- null si no hubo diferencias
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- ship_transfer: aprueba/envía una transferencia. Descuenta del origen y deja
-- la transferencia 'in_transit'. El stock queda "en camino" (fuera del origen,
-- aún no en destino).
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.ship_transfer(p_transfer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tr   public.warehouse_transfers%rowtype;
  v_line public.warehouse_transfer_lines%rowtype;
  v_user uuid := auth.uid();
begin
  select * into v_tr from public.warehouse_transfers where id = p_transfer_id for update;
  if not found then
    raise exception 'Transferencia inexistente.' using errcode = 'P0002';
  end if;
  if v_tr.company_id <> public.current_company_id()
     or not public.has_permission('transfers.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_tr.status not in ('approved', 'preparing') then
    raise exception 'La transferencia debe estar aprobada o en preparación (actual: %).', v_tr.status
      using errcode = 'P0001';
  end if;

  for v_line in
    select * from public.warehouse_transfer_lines where transfer_id = p_transfer_id
  loop
    perform public.apply_inventory_movement(
      v_tr.company_id, v_line.product_id, v_tr.source_warehouse_id,
      'out', 'transfer_out', v_line.quantity, 0,
      'transfer', v_tr.id, v_tr.document_number,
      'Salida por transferencia', v_user
    );
  end loop;

  update public.warehouse_transfers
    set status = 'in_transit', shipped_at = now(), approved_by = coalesce(approved_by, v_user)
    where id = p_transfer_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- receive_transfer: recibe (total o parcialmente) una transferencia en tránsito.
-- Suma al destino las cantidades recibidas por línea. Actualiza received_qty y
-- pasa a 'received' o 'partially_received'.
-- p_lines es un jsonb array: [{"line_id": uuid, "qty": number}, ...]
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.receive_transfer(
  p_transfer_id uuid,
  p_lines       jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tr        public.warehouse_transfers%rowtype;
  v_line      public.warehouse_transfer_lines%rowtype;
  v_item      jsonb;
  v_recv_qty  numeric;
  v_pending   numeric;
  v_all_done  boolean;
  v_user      uuid := auth.uid();
begin
  select * into v_tr from public.warehouse_transfers where id = p_transfer_id for update;
  if not found then
    raise exception 'Transferencia inexistente.' using errcode = 'P0002';
  end if;
  if v_tr.company_id <> public.current_company_id()
     or not public.has_permission('transfers.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_tr.status not in ('in_transit', 'partially_received') then
    raise exception 'La transferencia no está en tránsito (actual: %).', v_tr.status
      using errcode = 'P0001';
  end if;

  for v_item in select * from jsonb_array_elements(p_lines)
  loop
    v_recv_qty := (v_item->>'qty')::numeric;
    if v_recv_qty is null or v_recv_qty <= 0 then continue; end if;

    select * into v_line from public.warehouse_transfer_lines
      where id = (v_item->>'line_id')::uuid and transfer_id = p_transfer_id
      for update;
    if not found then
      raise exception 'Línea de transferencia inexistente.' using errcode = 'P0002';
    end if;

    v_pending := v_line.quantity - v_line.received_qty;
    if v_recv_qty > v_pending then
      raise exception 'No se puede recibir más de lo pendiente (pendiente: %, recibido: %).',
        v_pending, v_recv_qty using errcode = 'P0001';
    end if;

    -- Entrada al almacén destino.
    perform public.apply_inventory_movement(
      v_tr.company_id, v_line.product_id, v_tr.dest_warehouse_id,
      'in', 'transfer_in', v_recv_qty, 0,
      'transfer', v_tr.id, v_tr.document_number,
      'Entrada por transferencia', v_user
    );

    update public.warehouse_transfer_lines
      set received_qty = received_qty + v_recv_qty
      where id = v_line.id;
  end loop;

  -- ¿Todas las líneas completamente recibidas?
  select bool_and(received_qty >= quantity) into v_all_done
  from public.warehouse_transfer_lines where transfer_id = p_transfer_id;

  update public.warehouse_transfers
    set status = case when v_all_done then 'received'::public.transfer_status
                      else 'partially_received'::public.transfer_status end,
        received_at = case when v_all_done then now() else received_at end
    where id = p_transfer_id;
end;
$$;

grant execute on function public.apply_adjustment(uuid) to authenticated;
grant execute on function public.start_stock_count(uuid) to authenticated;
grant execute on function public.finish_stock_count(uuid) to authenticated;
grant execute on function public.ship_transfer(uuid) to authenticated;
grant execute on function public.receive_transfer(uuid, jsonb) to authenticated;
