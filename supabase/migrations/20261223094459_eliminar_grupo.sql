-- Quien administra un grupo puede eliminarlo para todos.
-- Con él se borran sus miembros, juegos, elecciones, mensajes y avisos. Los logros se conservan.
-- La foto la borra antes la app: después ya nadie tiene permiso.
create function public.eliminar_grupo(p_grupo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_admin(p_grupo_id) then
    raise exception 'Solo quien administra el grupo puede eliminarlo.';
  end if;
  delete from public.grupos where id = p_grupo_id;
end $$;

revoke execute on function public.eliminar_grupo from public, anon, authenticated;
grant execute on function public.eliminar_grupo to authenticated;
