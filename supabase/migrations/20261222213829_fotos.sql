-- Fotos de perfil e imágenes de grupo.
-- Cada una tiene una ruta fija: usuarios/<id>.jpg o grupos/<id>.jpg. Al cambiarla se reemplaza.
-- El almacén es privado: la app pide enlaces temporales de las fotos que puede ver.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 1048576, array['image/jpeg']);

-- Id que hay en la ruta, o null si la ruta no es de ese tipo.
create function privado.id_de_foto(p_ruta text, p_tipo text) returns uuid
language sql immutable set search_path = '' as $$
  select substring(
    p_ruta from '^' || p_tipo || '/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.jpg$'
  )::uuid
$$;

-- Ven mi foto quienes comparten grupo conmigo. La de un grupo, sus miembros
-- y, si el grupo es público, cualquiera con cuenta.
create function privado.puede_ver_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    privado.id_de_foto(p_ruta, 'usuarios') = (select auth.uid())
    or privado.comparte_grupo(privado.id_de_foto(p_ruta, 'usuarios'))
    or privado.es_miembro(privado.id_de_foto(p_ruta, 'grupos'))
    or exists (
      select 1 from public.grupos
      where id = privado.id_de_foto(p_ruta, 'grupos') and tipo = 'publico'
    ),
    false
  )
$$;

-- Cada persona cambia su foto; la del grupo, quien lo administra.
create function privado.puede_cambiar_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    privado.id_de_foto(p_ruta, 'usuarios') = (select auth.uid())
    or exists (
      select 1 from public.miembros_grupo
      where grupo_id = privado.id_de_foto(p_ruta, 'grupos')
        and usuario_id = (select auth.uid())
        and rol = 'admin'
    ),
    false
  )
$$;

revoke execute on function
  privado.id_de_foto, privado.puede_ver_foto, privado.puede_cambiar_foto
from public, anon, authenticated;
grant execute on function privado.puede_ver_foto, privado.puede_cambiar_foto to authenticated;

create policy "ver fotos" on storage.objects
for select to authenticated
using (bucket_id = 'fotos' and privado.puede_ver_foto(name));

create policy "poner fotos" on storage.objects
for insert to authenticated
with check (bucket_id = 'fotos' and privado.puede_cambiar_foto(name));

create policy "cambiar fotos" on storage.objects
for update to authenticated
using (bucket_id = 'fotos' and privado.puede_cambiar_foto(name))
with check (bucket_id = 'fotos' and privado.puede_cambiar_foto(name));

create policy "quitar fotos" on storage.objects
for delete to authenticated
using (bucket_id = 'fotos' and privado.puede_cambiar_foto(name));
