-- La Champions tiene eliminatorias. Cada partido de ida o de vuelta cuenta como una jornada más:
-- 1 a 8, la fase de liga; 9 y 10, el play-off; 11 y 12, octavos; 13 y 14, cuartos;
-- 15 y 16, semifinales; 17, la final. Sus nombres también están en src/lib/jornadas.ts.

-- Los partidos de una respuesta de football-data.org con su número de jornada.
-- Deja fuera las rondas previas. Los cruces sin decidir vienen sin equipos.
create function privado.leer_partidos(p_partidos jsonb)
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
        -- El play-off de verano, antes de la fase de liga, es una ronda previa.
        when fase like 'PLAYOFF%'
          and fecha > max(fecha) filter (where fase = 'LEAGUE_STAGE') over () then 9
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
revoke execute on function privado.leer_partidos from public, anon, authenticated;

create or replace function public.actualizar_liga(p_datos jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_liga text := p_datos -> 'competition' ->> 'code';
  v_partidos jsonb := p_datos -> 'matches';
  v_total integer;
begin
  insert into public.ligas (codigo, nombre)
  values (v_liga, p_datos -> 'competition' ->> 'name')
  on conflict (codigo) do nothing;

  insert into public.temporadas (id, liga, fecha_inicio, fecha_fin)
  select distinct on (id) id, v_liga, inicio, fin
  from (
    select (m -> 'season' ->> 'id')::integer as id,
      (m -> 'season' ->> 'startDate')::date as inicio,
      (m -> 'season' ->> 'endDate')::date as fin
    from jsonb_array_elements(v_partidos) m
  ) t
  on conflict (id) do update
  set fecha_inicio = excluded.fecha_inicio, fecha_fin = excluded.fecha_fin;

  insert into public.equipos (id, nombre, nombre_corto)
  select distinct on (id) id, nombre, coalesce(corto, nombre)
  from (
    select (t ->> 'id')::integer as id, t ->> 'name' as nombre, t ->> 'shortName' as corto
    from jsonb_array_elements(v_partidos) m,
      lateral (values (m -> 'homeTeam'), (m -> 'awayTeam')) e (t)
  ) x
  where id is not null
  on conflict (id) do update
  set nombre = excluded.nombre, nombre_corto = excluded.nombre_corto;

  insert into public.jornadas (temporada_id, numero)
  select distinct temporada_id, numero from privado.leer_partidos(v_partidos)
  where numero is not null
  on conflict (temporada_id, numero) do nothing;

  insert into public.partidos (
    id, jornada_id, local_id, visitante_id, fecha, hora_confirmada,
    estado, goles_local, goles_visitante
  )
  select x.id, j.id, x.local_id, x.visitante_id, x.fecha, x.status <> 'SCHEDULED',
    case
      when x.status in ('FINISHED', 'AWARDED')
        and x.goles_local is not null and x.goles_visitante is not null then 'terminado'
      when x.status in ('SCHEDULED', 'TIMED') then 'pendiente'
      when x.status in ('POSTPONED', 'SUSPENDED') then 'aplazado'
      when x.status = 'CANCELLED' then 'cancelado'
      else 'en_juego'
    end,
    x.goles_local, x.goles_visitante
  from privado.leer_partidos(v_partidos) x
  join public.jornadas j on j.temporada_id = x.temporada_id and j.numero = x.numero
  where x.local_id is not null and x.visitante_id is not null
  on conflict (id) do update set
    jornada_id = excluded.jornada_id, fecha = excluded.fecha,
    hora_confirmada = excluded.hora_confirmada, estado = excluded.estado,
    goles_local = excluded.goles_local, goles_visitante = excluded.goles_visitante;
  get diagnostics v_total = row_count;

  -- El límite es el primer partido de la jornada, sin contar los adelantados
  -- más de 4 días ni los aplazados. Una vez pasado, ya no se mueve.
  update public.jornadas j set limite = l.limite
  from (
    select m.jornada_id, min(m.fecha) as limite
    from public.partidos m
    join (
      select jornada_id, percentile_disc(0.5) within group (order by fecha) as mediana
      from public.partidos where estado <> 'aplazado' group by jornada_id
    ) c on c.jornada_id = m.jornada_id
    where m.estado <> 'aplazado' and m.fecha >= c.mediana - interval '4 days'
    group by m.jornada_id
  ) l
  where j.id = l.jornada_id and (j.limite is null or j.limite > now())
    and j.limite is distinct from l.limite;

  perform privado.resolver();
  return v_total;
end $$;

-- Se carga sin enseñarla todavía: sigue con activa = false.
insert into public.ligas (codigo, nombre) values ('CL', 'Champions League');
