-- Avisos dentro de la app y estadísticas de los jugadores.

create table public.avisos (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  -- Identifica el hecho del que se avisa, para no repetirlo.
  clave text not null unique,
  mensaje text not null,
  leido boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.avisos (usuario_id, created_at desc);
create index on public.avisos (grupo_id);

alter table public.avisos enable row level security;
revoke all on public.avisos from anon, authenticated;
grant select, update (leido) on public.avisos to authenticated;
grant select, insert, update, delete on public.avisos to service_role;

create policy "ver mis avisos" on public.avisos
for select to authenticated using (usuario_id = (select auth.uid()));
create policy "marcar mis avisos como leídos" on public.avisos
for update to authenticated
using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

-- Crea los avisos que falten a partir del estado de los juegos.
create function privado.avisar() returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avisos (usuario_id, grupo_id, clave, mensaje)
  select p.usuario_id, g.id, a.clave, a.mensaje
  from public.participantes p
  join public.grupo_ediciones e on e.id = p.edicion_id
  join public.grupos g on g.id = e.grupo_id
  join public.jornadas inicio on inicio.id = e.jornada_inicio_id
  cross join lateral (
    select 'empieza:' || p.id as clave,
      format('Empieza el juego en %s. Elige equipo para la jornada %s.', g.nombre, inicio.numero)
        as mensaje
    where e.estado = 'activa' and inicio.limite > now()

    union all
    -- Falta un día o menos para el límite y aún no ha elegido.
    select format('recordatorio:%s:%s', p.id, j.id),
      format('Te queda menos de un día para elegir equipo en %s (jornada %s).', g.nombre, j.numero)
    from public.jornadas j
    where e.estado = 'activa' and p.estado = 'vivo'
      and j.temporada_id = e.temporada_id and j.numero >= inicio.numero
      and j.limite > now() and j.limite <= now() + interval '1 day'
      and not exists (
        select 1 from public.selecciones s
        where s.participante_id = p.id and s.jornada_id = j.id
      )

    union all
    select format('superada:%s:%s', p.id, j.id),
      format('Superas la jornada %s con %s y sigues en %s.', j.numero, q.nombre_corto, g.nombre)
    from public.selecciones s
    join public.jornadas j on j.id = s.jornada_id
    join public.equipos q on q.id = s.equipo_id
    where p.estado = 'vivo' and s.participante_id = p.id and s.resultado = 'superada'
      and j.limite <= now()

    union all
    select format('eliminado:%s:%s', p.id, p.eliminado_en),
      format('Quedas fuera en la jornada %s en %s.', p.eliminado_en, g.nombre)
    where p.estado = 'eliminado'

    union all
    select 'ganador:' || p.id, format('¡Has ganado el juego en %s!', g.nombre)
    where p.estado = 'ganador'
  ) a
  on conflict (clave) do nothing;
end $$;

select cron.schedule('avisar', '*/5 * * * *', 'select privado.avisar()');

-- Estadísticas de los miembros de un grupo en sus juegos. Se aplican los permisos
-- de quien pregunta, así que solo cuentan elecciones que ya puede ver.
create function public.clasificacion_grupo(p_grupo_id uuid)
returns table (usuario_id uuid, nick text, jugados bigint, ganados bigint, aciertos bigint, fallos bigint)
language sql stable set search_path = '' as $$
  select u.id, u.nick,
    count(distinct p.id) filter (where e.estado = 'terminada'),
    count(distinct p.id) filter (where p.estado = 'ganador'),
    count(*) filter (where s.resultado = 'superada'),
    count(*) filter (where s.resultado = 'fallada')
  from public.miembros_grupo m
  join public.usuarios u on u.id = m.usuario_id
  left join public.grupo_ediciones e on e.grupo_id = m.grupo_id
  left join public.participantes p on p.edicion_id = e.id and p.usuario_id = m.usuario_id
  left join public.selecciones s on s.participante_id = p.id
  where m.grupo_id = p_grupo_id
  group by u.id, u.nick
  order by 4 desc, 5 desc, 6, 2
$$;

create function public.mis_estadisticas()
returns table (jugados bigint, ganados bigint, aciertos bigint, fallos bigint)
language sql stable set search_path = '' as $$
  select count(distinct p.id) filter (where e.estado = 'terminada'),
    count(distinct p.id) filter (where p.estado = 'ganador'),
    count(*) filter (where s.resultado = 'superada'),
    count(*) filter (where s.resultado = 'fallada')
  from public.participantes p
  join public.grupo_ediciones e on e.id = p.edicion_id
  left join public.selecciones s on s.participante_id = p.id
  where p.usuario_id = (select auth.uid())
$$;

revoke execute on function
  privado.avisar, public.clasificacion_grupo, public.mis_estadisticas
from public, anon, authenticated;
grant execute on function public.clasificacion_grupo, public.mis_estadisticas to authenticated;
