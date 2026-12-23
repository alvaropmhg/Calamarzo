-- Quién ha elegido ya para la jornada abierta. Solo dice quién, nunca qué equipo: eso lo sigue
-- guardando la tabla `selecciones` hasta que cierra el plazo.
create function public.quien_ha_elegido(p_edicion_id uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select s.participante_id
  from public.selecciones s
  join public.participantes p on p.id = s.participante_id
  where p.edicion_id = p_edicion_id and privado.ve_edicion(p_edicion_id)
    -- La misma jornada en la que se puede elegir ahora.
    and s.jornada_id = (
      select j.id
      from public.grupo_ediciones e
      join public.jornadas inicio on inicio.id = e.jornada_inicio_id
      join public.jornadas j on j.temporada_id = e.temporada_id and j.numero >= inicio.numero
      where e.id = p_edicion_id and e.estado = 'activa' and j.limite > now()
      order by j.limite limit 1
    )
$$;
revoke execute on function public.quien_ha_elegido from public, anon, authenticated;
grant execute on function public.quien_ha_elegido to authenticated;
