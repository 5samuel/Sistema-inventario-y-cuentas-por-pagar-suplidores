-- ============================================================================
-- MotechicoFarms — Migración 0031: Aprobación multinivel de OC por monto (Fase 10)
--
-- Cuando el total de una orden de compra supera el umbral configurado en el
-- parámetro 'po_approval_threshold', la aprobación exige un permiso adicional
-- (purchase_orders.approve_high). Así, montos pequeños los aprueba compras y
-- los grandes requieren un aprobador de mayor nivel. Umbral 0 = sin restricción
-- adicional (comportamiento anterior).
-- ============================================================================

-- ─── Permiso de aprobación de alto monto ────────────────────────────────────
insert into public.permissions (code, module, description) values
  ('purchase_orders.approve_high', 'Compras', 'Aprobar órdenes de compra de alto monto')
on conflict (code) do nothing;

-- Otórgalo solo a admin (que ya tiene todos por is_admin, pero lo dejamos
-- explícito para el rol admin del sistema por claridad).
do $$
declare v_perm uuid; v_admin uuid;
begin
  select id into v_perm from public.permissions where code = 'purchase_orders.approve_high';
  select id into v_admin from public.roles where code = 'admin' and company_id is null;
  if v_perm is not null and v_admin is not null then
    insert into public.role_permissions (role_id, permission_id)
    values (v_admin, v_perm)
    on conflict do nothing;
  end if;
end$$;

-- ─── Reescritura de approve_purchase_order con control por monto ─────────────
create or replace function public.approve_purchase_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po        public.purchase_orders%rowtype;
  v_lines     int;
  v_threshold numeric(18,4);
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

  -- Control por monto: si el total supera el umbral, exige permiso de alto nivel.
  v_threshold := coalesce(nullif(public.get_parameter('po_approval_threshold', '0'), '')::numeric, 0);
  if v_threshold > 0 and v_po.total > v_threshold
     and not public.has_permission('purchase_orders.approve_high') then
    raise exception
      'Esta orden (%.2f) supera el umbral de aprobación (%.2f) y requiere un aprobador de alto nivel.',
      v_po.total, v_threshold
      using errcode = '42501';
  end if;

  update public.purchase_orders
    set status = 'approved', approved_by = auth.uid(), approved_at = now()
    where id = p_order_id;
end;
$$;

grant execute on function public.approve_purchase_order(uuid) to authenticated;
