-- Si vale el empate también se puede cambiar hasta que cierra la primera jornada del juego.
alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check check (tipo in (
  'empieza', 'plazo', 'superada', 'caida', 'fuera', 'ganador', 'logro', 'denuncia', 'revisada',
  'vidas', 'empate'
));

create function public.cambiar_empate(p_edicion_id uuid, p_permite_empate boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_edicion record;
begin
  -- La bloquea para que no se resuelva a la vez.
  select e.id, e.grupo_id, e.permite_empate, g.nombre, inicio.limite into v_edicion
  from public.grupo_ediciones e
  join public.grupos g on g.id = e.grupo_id
  join public.jornadas inicio on inicio.id = e.jornada_inicio_id
  where e.id = p_edicion_id and e.estado = 'activa'
  for update of e;
  if not found or not privado.es_admin(v_edicion.grupo_id) then
    raise exception 'Solo quien administra el grupo puede cambiar si vale el empate.';
  end if;
  if v_edicion.limite <= clock_timestamp() then
    raise exception 'La primera jornada ya ha cerrado, así que en este juego no se puede cambiar si vale el empate.';
  end if;
  if p_permite_empate is null then
    raise exception 'Falta decir si vale el empate.';
  end if;

  if p_permite_empate = v_edicion.permite_empate then
    return;
  end if;
  update public.grupo_ediciones set permite_empate = p_permite_empate where id = v_edicion.id;

  -- Un solo aviso por persona: si se vuelve a cambiar, se pone al día.
  insert into public.avisos (usuario_id, grupo_id, tipo, clave, mensaje)
  select p.usuario_id, v_edicion.grupo_id, 'empate', 'empate:' || p.id,
    case when p_permite_empate
      then format('Cambio en %s: ahora el empate también vale. Sigues si tu equipo gana o empata.', v_edicion.nombre)
      else format('Cambio en %s: ahora el empate no vale. Sigues solo si tu equipo gana.', v_edicion.nombre)
    end
  from public.participantes p
  where p.edicion_id = v_edicion.id and p.usuario_id <> (select auth.uid())
  on conflict (clave) do update
  set mensaje = excluded.mensaje, leido = false, created_at = now();
end $$;

revoke execute on function public.cambiar_empate from public, anon, authenticated;
grant execute on function public.cambiar_empate to authenticated;
