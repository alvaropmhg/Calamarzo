-- Ayuda para elegir equipo: posición en la liga y últimos resultados.
-- La posición viene de football-data.org, porque cada liga desempata a su manera.

create table public.posiciones (
  temporada_id integer not null references public.temporadas (id),
  equipo_id integer not null references public.equipos (id),
  posicion integer not null,
  puntos integer not null,
  primary key (temporada_id, equipo_id)
);
create index on public.posiciones (equipo_id);

alter table public.posiciones enable row level security;
revoke all on public.posiciones from anon, authenticated;
grant select on public.posiciones to authenticated;
grant select, insert, update, delete on public.posiciones to service_role;
create policy "ver posiciones" on public.posiciones for select to authenticated using (true);

-- Guarda la respuesta de football-data.org con la clasificación de una liga.
create function public.actualizar_posiciones(p_datos jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_total integer;
begin
  insert into public.posiciones (temporada_id, equipo_id, posicion, puntos)
  select (p_datos -> 'season' ->> 'id')::integer, (f -> 'team' ->> 'id')::integer,
    (f ->> 'position')::integer, (f ->> 'points')::integer
  from jsonb_array_elements(p_datos -> 'standings') s,
    lateral jsonb_array_elements(s -> 'table') f
  where s ->> 'type' = 'TOTAL'
  on conflict (temporada_id, equipo_id) do update
  set posicion = excluded.posicion, puntos = excluded.puntos;
  get diagnostics v_total = row_count;
  return v_total;
end $$;

-- Una fila por equipo. `ultimos` lleva sus cinco últimos partidos terminados, del más
-- antiguo al más reciente: G ganado, E empatado y P perdido.
create function public.ayuda_equipos(p_temporada_id integer)
returns table (equipo_id integer, posicion integer, puntos integer, ultimos text)
language sql stable set search_path = '' as $$
  select c.equipo_id, c.posicion, c.puntos, coalesce(u.ultimos, '')
  from public.posiciones c
  left join lateral (
    select string_agg(r.letra, '' order by r.fecha) as ultimos
    from (
      select m.fecha,
        case
          when m.goles_local = m.goles_visitante then 'E'
          when (m.goles_local > m.goles_visitante) = (m.local_id = c.equipo_id) then 'G'
          else 'P'
        end as letra
      from public.partidos m
      join public.jornadas j on j.id = m.jornada_id
      where j.temporada_id = c.temporada_id and m.estado = 'terminado'
        and c.equipo_id in (m.local_id, m.visitante_id)
      order by m.fecha desc
      limit 5
    ) r
  ) u on true
  where c.temporada_id = p_temporada_id
$$;

revoke execute on function public.actualizar_posiciones, public.ayuda_equipos
from public, anon, authenticated;
grant execute on function public.actualizar_posiciones to service_role;
grant execute on function public.ayuda_equipos to authenticated;
