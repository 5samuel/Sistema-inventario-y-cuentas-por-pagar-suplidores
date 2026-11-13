-- ============================================================================
-- MotechicoFarms — Migración 0032: Almacenamiento de adjuntos (Fase 10)
--
-- Configura el bucket privado 'attachments' de Supabase Storage y sus políticas
-- RLS sobre storage.objects. Los archivos se organizan por empresa:
--   attachments/{company_id}/goods_receipts/{receipt_id}/{filename}
-- La primera carpeta del path es el company_id, lo que permite aislar por
-- empresa en las políticas (igual patrón que el resto del sistema).
--
-- NOTA: en un proyecto Supabase real, el esquema 'storage' y sus tablas
-- (storage.buckets, storage.objects) ya existen. Este archivo asume su
-- presencia; en entornos sin Storage, las sentencias sobre storage.* se
-- omiten con el bloque condicional.
-- ============================================================================

do $$
begin
  -- Solo si el esquema storage existe (proyecto Supabase real).
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then

    -- Crea el bucket privado si no existe.
    insert into storage.buckets (id, name, public)
    values ('attachments', 'attachments', false)
    on conflict (id) do nothing;

    -- Limpia políticas previas (idempotencia).
    drop policy if exists attachments_select on storage.objects;
    drop policy if exists attachments_insert on storage.objects;
    drop policy if exists attachments_delete on storage.objects;

    -- Lectura: usuarios autenticados de la empresa dueña del archivo.
    -- La primera carpeta del path (storage.foldername) es el company_id.
    execute $pol$
      create policy attachments_select on storage.objects
        for select to authenticated
        using (
          bucket_id = 'attachments'
          and (storage.foldername(name))[1] = public.current_company_id()::text
        )
    $pol$;

    -- Subida: usuarios con permiso de gestión de recepciones, en su empresa.
    execute $pol$
      create policy attachments_insert on storage.objects
        for insert to authenticated
        with check (
          bucket_id = 'attachments'
          and (storage.foldername(name))[1] = public.current_company_id()::text
          and public.has_permission('goods_receipts.manage')
        )
    $pol$;

    -- Borrado: mismo permiso, misma empresa.
    execute $pol$
      create policy attachments_delete on storage.objects
        for delete to authenticated
        using (
          bucket_id = 'attachments'
          and (storage.foldername(name))[1] = public.current_company_id()::text
          and public.has_permission('goods_receipts.manage')
        )
    $pol$;

    raise notice 'Bucket attachments y políticas de Storage configurados.';
  else
    raise notice 'Esquema storage no presente (entorno sin Supabase Storage); se omite.';
  end if;
end$$;

-- ─── RLS de la tabla de metadatos de adjuntos ───────────────────────────────
-- (La tabla goods_receipt_attachments existe desde 0016; aquí reemplazamos sus
-- políticas por unas explícitas y quitamos las antiguas FOR ALL redundantes.)
alter table public.goods_receipt_attachments enable row level security;

drop policy if exists gr_attachments_select on public.goods_receipt_attachments;
drop policy if exists gr_attachments_modify on public.goods_receipt_attachments;
drop policy if exists gra_select on public.goods_receipt_attachments;
drop policy if exists gra_insert on public.goods_receipt_attachments;
drop policy if exists gra_delete on public.goods_receipt_attachments;

create policy gra_select on public.goods_receipt_attachments
  for select to authenticated
  using (company_id = public.current_company_id() and public.has_permission('goods_receipts.view'));
create policy gra_insert on public.goods_receipt_attachments
  for insert to authenticated
  with check (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'));
create policy gra_delete on public.goods_receipt_attachments
  for delete to authenticated
  using (company_id = public.current_company_id() and public.has_permission('goods_receipts.manage'));

grant select, insert, delete on public.goods_receipt_attachments to authenticated;
