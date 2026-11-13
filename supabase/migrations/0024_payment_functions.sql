-- ============================================================================
-- MotechicoFarms — Migración 0024: Funciones de cuentas por pagar
-- apply_payment (registra pago + aplica a facturas), recalc_invoice_status,
-- supplier_statement (estado de cuenta consolidado).
-- ============================================================================

-- ────────────────────────────────────────────────────────────────────────────
-- recalc_invoice_status: ajusta el estado de la factura según lo pagado.
-- Se llama tras aplicar/cancelar pagos.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.recalc_invoice_status(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_inv public.supplier_invoices%rowtype;
begin
  select * into v_inv from public.supplier_invoices where id = p_invoice_id for update;
  if not found then return; end if;

  update public.supplier_invoices
    set status = case
                   when v_inv.status in ('cancelled', 'void', 'draft') then v_inv.status
                   when paid_amount >= total then 'paid'::public.invoice_status
                   when paid_amount > 0 then 'partially_paid'::public.invoice_status
                   else 'pending'::public.invoice_status
                 end,
        updated_at = now()
    where id = p_invoice_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- apply_payment: EL corazón de la Fase 6. Registra un pago a un suplidor y lo
-- aplica a una o varias facturas. Por cada aplicación:
--   • Valida que la factura sea del mismo suplidor y empresa.
--   • Valida que no se pague más que el saldo pendiente de la factura.
--   • Registra la aplicación (payment_applications).
--   • Incrementa paid_amount de la factura y recalcula su estado.
-- Valida que la suma aplicada no exceda el monto del pago. Todo atómico.
--
-- p_applications: jsonb array [{"invoice_id": uuid, "amount": number}, ...]
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.apply_payment(
  p_payment_id   uuid,
  p_applications jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pay      public.supplier_payments%rowtype;
  v_inv      public.supplier_invoices%rowtype;
  v_item     jsonb;
  v_amount   numeric(18,4);
  v_total    numeric(18,4) := 0;
begin
  select * into v_pay from public.supplier_payments where id = p_payment_id for update;
  if not found then
    raise exception 'Pago inexistente.' using errcode = 'P0002';
  end if;
  if v_pay.company_id <> public.current_company_id()
     or not public.has_permission('supplier_payments.manage') then
    raise exception 'Sin permiso o empresa incorrecta.' using errcode = '42501';
  end if;
  if v_pay.status <> 'draft' then
    raise exception 'El pago ya fue procesado (estado: %).', v_pay.status
      using errcode = 'P0001';
  end if;

  for v_item in select * from jsonb_array_elements(p_applications)
  loop
    v_amount := (v_item->>'amount')::numeric;
    if v_amount is null or v_amount <= 0 then continue; end if;

    -- Bloquea la factura y valida.
    select * into v_inv from public.supplier_invoices
      where id = (v_item->>'invoice_id')::uuid for update;
    if not found then
      raise exception 'Factura inexistente.' using errcode = 'P0002';
    end if;
    if v_inv.company_id <> v_pay.company_id then
      raise exception 'La factura es de otra empresa.' using errcode = '42501';
    end if;
    if v_inv.supplier_id <> v_pay.supplier_id then
      raise exception 'La factura pertenece a otro suplidor.' using errcode = 'P0001';
    end if;
    if v_inv.status in ('cancelled', 'void') then
      raise exception 'No se puede pagar una factura anulada.' using errcode = 'P0001';
    end if;
    if v_amount > v_inv.balance then
      raise exception
        'El monto aplicado (%) excede el saldo de la factura (%).', v_amount, v_inv.balance
        using errcode = 'P0001';
    end if;

    insert into public.payment_applications (company_id, payment_id, invoice_id, amount)
    values (v_pay.company_id, p_payment_id, v_inv.id, v_amount);

    update public.supplier_invoices
      set paid_amount = paid_amount + v_amount
      where id = v_inv.id;
    perform public.recalc_invoice_status(v_inv.id);

    v_total := v_total + v_amount;
  end loop;

  -- La suma aplicada no puede exceder el monto del pago.
  if v_total > v_pay.amount then
    raise exception
      'El total aplicado (%) excede el monto del pago (%).', v_total, v_pay.amount
      using errcode = 'P0001';
  end if;
  if v_total <= 0 then
    raise exception 'Debes aplicar el pago a al menos una factura.' using errcode = 'P0001';
  end if;

  update public.supplier_payments
    set applied_amount = v_total,
        status = 'applied',
        updated_at = now()
    where id = p_payment_id;
end;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- supplier_statement: estado de cuenta de un suplidor. Devuelve las facturas
-- con su saldo, ordenadas por fecha. La suma de balances es la deuda total.
-- ────────────────────────────────────────────────────────────────────────────
create or replace function public.supplier_statement(p_supplier_id uuid)
returns table (
  invoice_id      uuid,
  document_number text,
  invoice_number  text,
  issue_date      date,
  due_date        date,
  total           numeric,
  paid_amount     numeric,
  balance         numeric,
  status          public.invoice_status
)
language sql
security definer
set search_path = public
as $$
  select
    i.id, i.document_number, i.invoice_number, i.issue_date, i.due_date,
    i.total, i.paid_amount, i.balance, i.status
  from public.supplier_invoices i
  where i.supplier_id = p_supplier_id
    and i.company_id = public.current_company_id()
    and public.has_permission('supplier_invoices.view')
    and i.status not in ('cancelled', 'void', 'draft')
  order by i.issue_date, i.created_at;
$$;

grant execute on function public.recalc_invoice_status(uuid) to authenticated;
grant execute on function public.apply_payment(uuid, jsonb) to authenticated;
grant execute on function public.supplier_statement(uuid) to authenticated;
