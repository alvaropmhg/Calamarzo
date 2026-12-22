-- Avisos con pantalla propia y logros.

-- El aviso de un logro no es de ningún grupo.
alter table public.avisos alter column grupo_id drop not null;
alter table public.avisos add column tipo text not null
  check (tipo in ('empieza', 'plazo', 'superada', 'caida', 'fuera', 'ganador', 'logro'));

-- Crea los avisos que falten a partir del estado de los juegos.
create or replace function privado.avisar() returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avisos (usuario_id, grupo_id, tipo, clave, mensaje)
  select p.usuario_id, g.id, a.tipo, a.clave, a.mensaje
  from public.participantes p
  join public.grupo_ediciones e on e.id = p.edicion_id
  join public.grupos g on g.id = e.grupo_id
  join public.jornadas inicio on inicio.id = e.jornada_inicio_id
  left join public.jornadas vuelta on vuelta.id = p.vuelta_id
  cross join lateral (
    select 'empieza' as tipo, 'empieza:' || p.id as clave,
      format('Empieza el juego en %s. Elige equipo para la jornada %s.', g.nombre, inicio.numero)
        as mensaje
    where e.estado = 'activa' and inicio.limite > now()
      and not exists (select 1 from public.selecciones s where s.participante_id = p.id)

    union all
    -- Falta un día o menos para el límite y aún no ha elegido.
    select 'plazo', format('recordatorio:%s:%s', p.id, j.id),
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
    select 'superada', format('superada:%s:%s', p.id, j.id),
      format('Superas la jornada %s con %s y sigues en %s.', j.numero, q.nombre_corto, g.nombre)
    from public.selecciones s
    join public.jornadas j on j.id = s.jornada_id
    join public.equipos q on q.id = s.equipo_id
    where p.estado = 'vivo' and s.participante_id = p.id and s.resultado = 'superada'
      and j.limite <= now()

    union all
    -- Ha caído, pero le quedan vidas y está a tiempo de volver.
    select 'caida', format('caida:%s:%s', p.id, p.eliminado_en),
      format(
        'Has caído en la jornada %s en %s. Puedes volver a entrar antes de que cierre la jornada %s.',
        p.eliminado_en, g.nombre, vuelta.numero
      )
    where e.estado = 'activa' and p.estado = 'eliminado' and vuelta.limite > now()

    union all
    -- Falta un día o menos para que se acabe ese plazo y hace rato que se le avisó de la caída.
    select 'plazo', format('vuelta:%s:%s', p.id, p.eliminado_en),
      format('Te queda menos de un día para volver a entrar en %s.', g.nombre)
    where e.estado = 'activa' and p.estado = 'eliminado'
      and vuelta.limite > now() and vuelta.limite <= now() + interval '1 day'
      and exists (
        select 1 from public.avisos v
        where v.clave = format('caida:%s:%s', p.id, p.eliminado_en)
          and v.created_at < now() - interval '6 hours'
      )

    union all
    select 'fuera', format('eliminado:%s:%s', p.id, p.eliminado_en),
      format('Quedas fuera en la jornada %s en %s.', p.eliminado_en, g.nombre)
    where p.estado = 'eliminado'
      and (e.estado = 'terminada' or vuelta.limite is null or vuelta.limite <= now())

    union all
    select 'ganador', 'ganador:' || p.id, format('¡Has ganado el juego en %s!', g.nombre)
    where p.estado = 'ganador'
  ) a
  on conflict (clave) do nothing;
end $$;

create table public.tipos_logro (
  codigo text primary key,
  orden integer not null unique,
  nombre text not null,
  descripcion text not null,
  objetivo integer not null
);
insert into public.tipos_logro (codigo, orden, nombre, descripcion, objetivo) values
  ('estreno', 1, 'Saque inicial', 'Elige equipo por primera vez.', 1),
  ('racha_5', 2, 'En racha', 'Supera 5 jornadas seguidas en un juego.', 5),
  ('racha_10', 3, 'Imparable', 'Supera 10 jornadas seguidas en un juego.', 10),
  ('viajero', 4, 'Buen viajero', 'Acierta 5 veces con un equipo que juega fuera de casa.', 5),
  ('segunda_vida', 5, 'Segunda vida', 'Supera una jornada después de volver a entrar.', 1),
  ('campeon', 6, 'Campeón', 'Gana un juego contra otros jugadores.', 1),
  ('tricampeon', 7, 'Tricampeón', 'Gana 3 juegos contra otros jugadores.', 3),
  ('ultimo_en_pie', 8, 'Último en pie', 'Gana en solitario un juego de 5 jugadores o más.', 1);

-- Un logro conseguido no se pierde, aunque se borre el grupo.
create table public.logros (
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  codigo text not null references public.tipos_logro (codigo),
  created_at timestamptz not null default now(),
  primary key (usuario_id, codigo)
);
create index on public.logros (codigo);

-- La app los lee con mis_logros().
alter table public.tipos_logro enable row level security;
alter table public.logros enable row level security;
revoke all on public.tipos_logro, public.logros from anon, authenticated;
grant select, insert, update, delete on public.tipos_logro, public.logros to service_role;

-- Cuánto lleva hecho cada persona de cada logro. Sin persona, los de todas.
create function privado.progreso_logros(p_usuario_id uuid default null)
returns table (usuario_id uuid, codigo text, valor integer)
language sql stable security definer set search_path = '' as $$
  with jugadas as (
    select p.usuario_id, p.id as participante_id, j.numero, s.resultado, p.perdonadas,
      m.visitante_id = s.equipo_id as fuera
    from public.participantes p
    join public.selecciones s on s.participante_id = p.id
    join public.jornadas j on j.id = s.jornada_id
    left join public.partidos m
      on m.jornada_id = s.jornada_id and s.equipo_id in (m.local_id, m.visitante_id)
    where p_usuario_id is null or p.usuario_id = p_usuario_id
  ),
  -- Las jornadas seguidas comparten la resta entre su número y su puesto.
  rachas as (
    select t.usuario_id, count(*)::integer as largo
    from (
      select g.usuario_id, g.participante_id,
        g.numero - row_number() over (partition by g.participante_id order by g.numero) as tramo
      from jugadas g where g.resultado = 'superada'
    ) t
    group by t.usuario_id, t.participante_id, t.tramo
  ),
  victorias as (
    select p.usuario_id, t.jugadores, t.ganadores
    from public.participantes p
    join lateral (
      select count(*) as jugadores, count(*) filter (where o.estado = 'ganador') as ganadores
      from public.participantes o where o.edicion_id = p.edicion_id
    ) t on true
    where p.estado = 'ganador' and t.jugadores > 1
      and (p_usuario_id is null or p.usuario_id = p_usuario_id)
  )
  select g.usuario_id, 'estreno', 1 from jugadas g group by g.usuario_id
  union all
  select r.usuario_id, c.codigo, max(r.largo)
  from rachas r cross join (values ('racha_5'), ('racha_10')) c (codigo)
  group by r.usuario_id, c.codigo
  union all
  select g.usuario_id, 'viajero', count(*)::integer
  from jugadas g where g.fuera and g.resultado = 'superada' group by g.usuario_id
  union all
  select g.usuario_id, 'segunda_vida', 1
  from jugadas g
  where g.resultado = 'superada' and g.numero > any (g.perdonadas)
  group by g.usuario_id
  union all
  select v.usuario_id, c.codigo, count(*)::integer
  from victorias v cross join (values ('campeon'), ('tricampeon')) c (codigo)
  group by v.usuario_id, c.codigo
  union all
  select v.usuario_id, 'ultimo_en_pie', 1
  from victorias v where v.ganadores = 1 and v.jugadores >= 5 group by v.usuario_id
$$;

-- Da los logros nuevos y avisa de cada uno.
create function privado.dar_logros() returns void
language sql security definer set search_path = '' as $$
  with nuevos as (
    insert into public.logros (usuario_id, codigo)
    select p.usuario_id, p.codigo
    from privado.progreso_logros() p
    join public.tipos_logro t on t.codigo = p.codigo
    where p.valor >= t.objetivo
    on conflict do nothing
    returning usuario_id, codigo
  )
  insert into public.avisos (usuario_id, tipo, clave, mensaje)
  select n.usuario_id, 'logro', format('logro:%s:%s', n.usuario_id, n.codigo),
    format('Nuevo logro: %s. %s', t.nombre, t.descripcion)
  from nuevos n
  join public.tipos_logro t on t.codigo = n.codigo
  on conflict (clave) do nothing
$$;

create function public.mis_logros()
returns table (
  codigo text, nombre text, descripcion text, objetivo integer, valor integer,
  conseguido timestamptz
)
language sql stable security definer set search_path = '' as $$
  select t.codigo, t.nombre, t.descripcion, t.objetivo,
    case when l.created_at is not null then t.objetivo
      else least(coalesce(p.valor, 0), t.objetivo) end,
    l.created_at
  from public.tipos_logro t
  left join public.logros l on l.codigo = t.codigo and l.usuario_id = (select auth.uid())
  left join privado.progreso_logros((select auth.uid())) p on p.codigo = t.codigo
  where (select auth.uid()) is not null
  order by t.orden
$$;

revoke execute on function
  privado.progreso_logros, privado.dar_logros, public.mis_logros
from public, anon, authenticated;
grant execute on function public.mis_logros to authenticated;

-- Un minuto después de resolver los juegos.
select cron.schedule(
  'avisar', '1-59/5 * * * *',
  'select privado.avisar(); select privado.dar_logros()'
);
