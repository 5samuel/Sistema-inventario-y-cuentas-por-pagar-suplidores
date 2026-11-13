-- ============================================================================
-- MotechicoFarms — Seed de desarrollo local
-- Crea una empresa, una sucursal y un almacén de ejemplo, y deja listo el
-- vínculo para el primer administrador.
--
-- IMPORTANTE: los usuarios se crean en Supabase Auth (panel o Admin API),
-- no aquí. El trigger handle_new_user genera el perfil automáticamente.
-- Tras crear el usuario administrador en Auth, ejecuta el bloque final
-- reemplazando el correo para asignarle empresa y rol admin.
-- ============================================================================

insert into public.companies (id, code, name, tax_id)
values ('00000000-0000-0000-0000-000000000001', 'DEMO', 'Empresa Demo MotechicoFarms', '000000000')
on conflict (code) do nothing;

insert into public.branches (id, company_id, code, name, address)
values (
  '00000000-0000-0000-0000-000000000010',
  '00000000-0000-0000-0000-000000000001',
  'CENTRAL', 'Sucursal Central', 'Av. Principal 100'
)
on conflict (company_id, code) do nothing;

insert into public.warehouses (id, company_id, branch_id, code, name, responsible)
values (
  '00000000-0000-0000-0000-000000000100',
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000010',
  'ALM-01', 'Almacén Principal', 'Responsable Demo'
)
on conflict (company_id, code) do nothing;

-- ── Tras crear el usuario admin en Supabase Auth, ejecuta esto ──
-- (reemplaza el correo por el real del administrador):
--
 update public.profiles
  set company_id = '00000000-0000-0000-0000-000000000001'
   where email = 'admin@tuempresa.com';

 insert into public.user_roles (user_id, role_id)
   select p.id, r.id
   from public.profiles p
   cross join public.roles r
   where p.email = 'admin@tuempresa.com'
     and r.code = 'admin' and r.company_id is null
   on conflict do nothing;
--
 insert into public.user_warehouses (user_id, warehouse_id)
   select p.id, '00000000-0000-0000-0000-000000000100'
      from public.profiles p
   where p.email = 'admin@tuempresa.com'
   on conflict do nothing;
