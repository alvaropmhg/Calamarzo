-- Lo que ve quien abre un enlace de invitación, tenga cuenta o no.
create function public.ver_invitacion(p_codigo text)
returns table (
  id uuid, nombre text, descripcion text, num_miembros bigint, max_participantes integer,
  liga text, vidas integer, soy_miembro boolean
)
language sql stable security definer set search_path = '' as $$
  select g.id, g.nombre, g.descripcion,
    (select count(*) from public.miembros_grupo m where m.grupo_id = g.id),
    g.max_participantes, l.nombre, g.vidas, privado.es_miembro(g.id)
  from public.grupos g
  join public.ligas l on l.codigo = g.liga
  where g.codigo = upper(trim(p_codigo))
$$;

revoke execute on function public.ver_invitacion from public, anon, authenticated;
grant execute on function public.ver_invitacion to anon, authenticated;
