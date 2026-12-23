-- Las vidas del juego en marcha se pueden cambiar hasta que cierra su primera jornada.
alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check check (tipo in (
  'empieza', 'plazo', 'superada', 'caida', 'fuera', 'ganador', 'logro', 'denuncia', 'revisada',
  'vidas'
));

create function public.cambiar_vidas(p_edicion_id uuid, p_vidas integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_edicion record;
begin
  -- La bloquea para que no se resuelva a la vez.
  select e.id, e.grupo_id, e.vidas, g.nombre, inicio.limite into v_edicion
  from public.grupo_ediciones e
  join public.grupos g on g.id = e.grupo_id
  join public.jornadas inicio on inicio.id = e.jornada_inicio_id
  where e.id = p_edicion_id and e.estado = 'activa'
  for update of e;
  if not found or not privado.es_admin(v_edicion.grupo_id) then
    raise exception 'Solo quien administra el grupo puede cambiar las vidas.';
  end if;
  if v_edicion.limite <= clock_timestamp() then
    raise exception 'La primera jornada ya ha cerrado, así que las vidas de este juego no se pueden cambiar.';
  end if;
  if p_vidas is null or p_vidas not between 0 and 5 then
    raise exception 'Las vidas deben estar entre 0 y 5.';
  end if;

  -- También quedan puestas para los juegos siguientes.
  update public.grupos set vidas = p_vidas where id = v_edicion.grupo_id;
  if p_vidas = v_edicion.vidas then
    return;
  end if;
  update public.grupo_ediciones set vidas = p_vidas where id = v_edicion.id;

  -- Un solo aviso por persona: si se vuelve a cambiar, se pone al día.
  insert into public.avisos (usuario_id, grupo_id, tipo, clave, mensaje)
  select p.usuario_id, v_edicion.grupo_id, 'vidas', 'vidas:' || p.id,
    case p_vidas
      when 0 then format('Cambio en %s: se juega sin segunda oportunidad. Quien cae queda fuera.', v_edicion.nombre)
      when 1 then format('Cambio en %s: ahora cada jugador tiene 1 vida para volver si cae.', v_edicion.nombre)
      else format('Cambio en %s: ahora cada jugador tiene %s vidas para volver si cae.', v_edicion.nombre, p_vidas)
    end
  from public.participantes p
  where p.edicion_id = v_edicion.id and p.usuario_id <> (select auth.uid())
  on conflict (clave) do update
  set mensaje = excluded.mensaje, leido = false, created_at = now();
end $$;

revoke execute on function public.cambiar_vidas from public, anon, authenticated;
grant execute on function public.cambiar_vidas to authenticated;
