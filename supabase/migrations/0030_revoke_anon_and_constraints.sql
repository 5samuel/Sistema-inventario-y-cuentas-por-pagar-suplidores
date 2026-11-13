-- ============================================================================
-- MotechicoFarms — Migración 0030: Revocación de anon y refuerzos (Fase 9)
--
-- En producción, el rol 'anon' (peticiones sin autenticar) no debe leer ni
-- escribir NADA del esquema de negocio. Se revoca todo acceso residual.
-- La auditoría detectó un SELECT de 'anon' sobre public.permissions.
-- ============================================================================

-- Revoca cualquier privilegio de 'anon' sobre el esquema public.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke all on all functions in schema public from anon;
revoke usage on schema public from anon;

-- Garantiza que 'authenticated' conserva lo suyo (idempotente).
grant usage on schema public to authenticated;

-- ============================================================================
-- Refuerzos de integridad: constraints que blindan invariantes de negocio
-- a nivel de base de datos (defensa en profundidad, más allá de la app).
-- ============================================================================

-- Un pago aplicado no puede quedar con applied_amount = 0.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'sp_applied_when_applied'
  ) then
    alter table public.supplier_payments
      add constraint sp_applied_when_applied
      check (status <> 'applied' or applied_amount > 0);
  end if;
end$$;

-- El costo promedio de un balance nunca debe ser negativo.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'balance_avg_cost_non_negative'
  ) then
    alter table public.inventory_balances
      add constraint balance_avg_cost_non_negative
      check (average_cost >= 0);
  end if;
end$$;

-- Las cantidades reservadas nunca exceden la cantidad física (ya existía la
-- semántica en las funciones; se blinda también como constraint).
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'balance_reserved_within_quantity'
  ) then
    alter table public.inventory_balances
      add constraint balance_reserved_within_quantity
      check (reserved <= quantity);
  end if;
end$$;
