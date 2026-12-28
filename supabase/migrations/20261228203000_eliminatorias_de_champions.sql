-- Eliminatorias de la Champions: sus nombres en los avisos y sus fechas antes de cada sorteo.

create or replace function privado.leer_partidos(p_partidos jsonb)
returns table (
  id integer, temporada_id integer, numero integer, local_id integer, visitante_id integer,
  fecha timestamptz, status text, goles_local integer, goles_visitante integer
)
language sql immutable set search_path = '' as $$
  with leidos as (
    select (m ->> 'id')::integer as id,
      (m -> 'season' ->> 'id')::integer as temporada_id,
      (m ->> 'matchday')::integer as matchday,
      m ->> 'stage' as fase,
      (m -> 'homeTeam' ->> 'id')::integer as local_id,
      (m -> 'awayTeam' ->> 'id')::integer as visitante_id,
      (m ->> 'utcDate')::timestamptz as fecha,
      m ->> 'status' as status,
      -- Cuenta el resultado de los 90 minutos: sin prórroga ni penaltis.
      coalesce(m #>> '{score,regularTime,home}', m #>> '{score,fullTime,home}')::integer as gl,
      coalesce(m #>> '{score,regularTime,away}', m #>> '{score,fullTime,away}')::integer as gv
    from jsonb_array_elements(p_partidos) m
  ),
  con_ronda as (
    select l.*,
      case
        when fase = 'FINAL' then 17
        when fase = 'SEMI_FINALS' then 15
        when fase = 'QUARTER_FINALS' then 13
        when fase = 'LAST_16' then 11
        -- El play-off de verano es una ronda previa.
        when fase like 'PLAYOFF%' and extract(month from fecha at time zone 'UTC') < 7 then 9
      end as ronda
    from leidos l
  )
  select c.id, c.temporada_id,
    case
      when c.ronda = 17 then 17
      -- La vuelta se juega al menos una semana después de la ida.
      when c.ronda is not null then c.ronda
        + (c.fecha > min(c.fecha) over (partition by c.temporada_id, c.ronda) + interval '5 days')::integer
      when c.fase ~ '^(PLAYOFF|QUALIFICATION|PRELIMINARY|ROUND_)' then null
      else c.matchday
    end,
    c.local_id, c.visitante_id, c.fecha, c.status, c.gl, c.gv
  from con_ronda c
$$;

-- Por ejemplo: "jornada 7", "ida de octavos" o "final". Siempre va detrás de "la".
create function privado.nombre_jornada(p_temporada_id integer, p_numero integer) returns text
language sql stable set search_path = '' as $$
  select case when t.liga = 'CL' and p_numero > 8 then (array[
      'ida del play-off', 'vuelta del play-off', 'ida de octavos', 'vuelta de octavos',
      'ida de cuartos', 'vuelta de cuartos', 'ida de semifinales', 'vuelta de semifinales',
      'final'
    ])[p_numero - 8]
    else 'jornada ' || p_numero end
  from public.temporadas t where t.id = p_temporada_id
$$;
revoke execute on function privado.nombre_jornada from public, anon, authenticated;

create or replace function privado.avisar() returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avisos (usuario_id, grupo_id, tipo, clave, mensaje, jornada)
  select p.usuario_id, g.id, a.tipo, a.clave, a.mensaje, a.jornada
  from public.participantes p
  join public.grupo_ediciones e on e.id = p.edicion_id
  join public.grupos g on g.id = e.grupo_id
  join public.jornadas inicio on inicio.id = e.jornada_inicio_id
  left join public.jornadas vuelta on vuelta.id = p.vuelta_id
  cross join lateral (
    select 'empieza' as tipo, 'empieza:' || p.id as clave,
      format('Empieza el juego en %s. Elige equipo para la %s.', g.nombre,
        privado.nombre_jornada(e.temporada_id, inicio.numero))
        as mensaje,
      null::integer as jornada
    where e.estado = 'activa' and inicio.limite > now()
      and not exists (select 1 from public.selecciones s where s.participante_id = p.id)

    union all
    -- Falta un día o menos para el límite y aún no ha elegido.
    select 'plazo', format('recordatorio:%s:%s', p.id, j.id),
      format('Te queda menos de un día para elegir equipo en %s (%s).', g.nombre,
        privado.nombre_jornada(e.temporada_id, j.numero)),
      null
    from public.jornadas j
    where e.estado = 'activa' and p.estado = 'vivo'
      and j.temporada_id = e.temporada_id and j.numero >= inicio.numero
      and j.limite > now() and j.limite <= now() + interval '1 day'
      and not exists (
        select 1 from public.selecciones s
        where s.participante_id = p.id and s.jornada_id = j.id
      )

    union all
    select 'superada', format('superada:%s:%s', p.id, j.id),
      format('Superas la %s con %s y sigues en %s.',
        privado.nombre_jornada(e.temporada_id, j.numero), q.nombre_corto, g.nombre),
      j.numero
    from public.selecciones s
    join public.jornadas j on j.id = s.jornada_id
    join public.equipos q on q.id = s.equipo_id
    where p.estado = 'vivo' and s.participante_id = p.id and s.resultado = 'superada'
      and j.limite <= now()

    union all
    -- Ha caído, pero le quedan vidas y está a tiempo de volver.
    select 'caida', format('caida:%s:%s', p.id, p.eliminado_en),
      format(
        'Has caído en la %s en %s. Puedes volver a entrar antes de que cierre la %s.',
        privado.nombre_jornada(e.temporada_id, p.eliminado_en), g.nombre,
        privado.nombre_jornada(e.temporada_id, vuelta.numero)
      ),
      null
    where e.estado = 'activa' and p.estado = 'eliminado' and vuelta.limite > now()

    union all
    -- Falta un día o menos para que se acabe ese plazo y hace rato que se le avisó de la caída.
    select 'plazo', format('vuelta:%s:%s', p.id, p.eliminado_en),
      format('Te queda menos de un día para volver a entrar en %s.', g.nombre),
      null
    where e.estado = 'activa' and p.estado = 'eliminado'
      and vuelta.limite > now() and vuelta.limite <= now() + interval '1 day'
      and exists (
        select 1 from public.avisos v
        where v.clave = format('caida:%s:%s', p.id, p.eliminado_en)
          and v.created_at < now() - interval '6 hours'
      )

    union all
    select 'fuera', format('eliminado:%s:%s', p.id, p.eliminado_en),
      format('Quedas fuera en la %s en %s.',
        privado.nombre_jornada(e.temporada_id, p.eliminado_en), g.nombre),
      p.eliminado_en
    where p.estado = 'eliminado'
      and (e.estado = 'terminada' or vuelta.limite is null or vuelta.limite <= now())

    union all
    select 'ganador', 'ganador:' || p.id, format('¡Has ganado el juego en %s!', g.nombre),
      null
    where p.estado = 'ganador'
  ) a
  on conflict (clave) do nothing;
end $$;

create or replace function public.mis_juegos()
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
  select e.grupo_id, j.numero,
    -- Mientras no se sepa quién juega, no toca elegir.
    case when exists (select 1 from public.partidos x where x.jornada_id = j.id) then j.limite end,
    yo.estado,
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

-- football-data.org no da los cruces hasta que se sortean. Sin estas jornadas, los juegos acabarían
-- con la fase de liga. La hora es provisional: al llegar los partidos, se pone la buena.
-- Fechas de la UEFA para la temporada 2026/27.
insert into public.jornadas (temporada_id, numero, limite)
select t.id, f.numero, f.limite::timestamptz
from (
  select id from public.temporadas
  where liga = 'CL' and fecha_inicio between '2026-06-01' and '2026-12-31'
) t
cross join (values
  (9, '2027-02-16 18:45 Europe/Madrid'), (10, '2027-02-23 18:45 Europe/Madrid'),
  (11, '2027-03-09 18:45 Europe/Madrid'), (12, '2027-03-16 18:45 Europe/Madrid'),
  (13, '2027-04-06 18:45 Europe/Madrid'), (14, '2027-04-13 18:45 Europe/Madrid'),
  (15, '2027-04-27 21:00 Europe/Madrid'), (16, '2027-05-04 21:00 Europe/Madrid'),
  (17, '2027-06-05 18:00 Europe/Madrid')
) f (numero, limite)
on conflict (temporada_id, numero) do nothing;
