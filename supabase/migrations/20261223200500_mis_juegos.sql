-- Los juegos en marcha de mis grupos: si ya he elegido equipo y cuánta gente falta.
create function public.mis_juegos()
returns table (
  grupo_id uuid,
  -- La jornada en la que se puede elegir ahora; null si no queda ninguna.
  jornada integer,
  limite timestamptz,
  -- null si no juego, porque entré con el juego ya empezado.
  estado text,
  -- Hasta cuándo puedo volver a entrar si he caído; null si ya no puedo.
  vuelta timestamptz,
  equipo_id integer,
  equipo text,
  vivos integer,
  elegidos integer
)
language sql stable security definer set search_path = '' as $$
  select e.grupo_id, j.numero, j.limite, yo.estado,
    case when yo.estado = 'eliminado' and v.limite > now() then v.limite end,
    q.id, q.nombre_corto, c.vivos, c.elegidos
  from public.miembros_grupo m
  join public.grupo_ediciones e on e.grupo_id = m.grupo_id and e.estado = 'activa'
  join public.jornadas inicio on inicio.id = e.jornada_inicio_id
  left join lateral (
    select a.id, a.numero, a.limite from public.jornadas a
    where a.temporada_id = e.temporada_id and a.numero >= inicio.numero and a.limite > now()
    order by a.limite limit 1
  ) j on true
  left join public.participantes yo on yo.edicion_id = e.id and yo.usuario_id = m.usuario_id
  left join public.jornadas v on v.id = yo.vuelta_id
  left join public.selecciones s
    on s.participante_id = yo.id and s.jornada_id = j.id and yo.estado = 'vivo'
  left join public.equipos q on q.id = s.equipo_id
  cross join lateral (
    select count(*)::integer as vivos, count(o.participante_id)::integer as elegidos
    from public.participantes p
    left join public.selecciones o on o.participante_id = p.id and o.jornada_id = j.id
    where p.edicion_id = e.id and p.estado = 'vivo'
  ) c
  where m.usuario_id = (select auth.uid())
$$;

revoke execute on function public.mis_juegos from public, anon, authenticated;
grant execute on function public.mis_juegos to authenticated;
