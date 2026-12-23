-- Cada persona ordena sus grupos a su gusto. Sin orden, los nuevos van primero.
alter table public.miembros_grupo add column orden integer;

create function public.ordenar_grupos(p_grupos uuid[]) returns void
language sql security definer set search_path = '' as $$
  update public.miembros_grupo m set orden = o.puesto
  from unnest(p_grupos) with ordinality o (grupo_id, puesto)
  where m.grupo_id = o.grupo_id and m.usuario_id = (select auth.uid())
$$;

revoke execute on function public.ordenar_grupos from public, anon, authenticated;
grant execute on function public.ordenar_grupos to authenticated;
