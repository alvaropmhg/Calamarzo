-- Ajustes: cada persona cambia su nick y quien administra un grupo, sus datos.
grant update (nick) on public.usuarios to authenticated;
create policy "cambiar mi nick" on public.usuarios
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

grant update (nombre, descripcion, tipo, max_participantes) on public.grupos to authenticated;
create policy "cambiar los grupos que administro" on public.grupos
for update to authenticated
using (privado.es_admin(id))
with check (privado.es_admin(id));

-- El máximo no puede quedar por debajo de los jugadores que ya hay.
create function privado.comprobar_maximo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_miembros integer;
begin
  select count(*) into v_miembros from public.miembros_grupo where grupo_id = new.id;
  if new.max_participantes < v_miembros then
    raise exception 'Ya sois % en el grupo. El máximo no puede ser menor.', v_miembros;
  end if;
  return new;
end $$;
revoke execute on function privado.comprobar_maximo from public, anon, authenticated;

create trigger comprobar_maximo before update of max_participantes on public.grupos
for each row execute function privado.comprobar_maximo();
