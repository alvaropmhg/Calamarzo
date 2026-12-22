-- El juego: liga, calendario, ediciones y elecciones.
-- Los id de temporadas, equipos y partidos son los de football-data.org.

create table public.ligas (
  codigo text primary key,
  nombre text not null
);

create table public.temporadas (
  id integer primary key,
  liga text not null references public.ligas (codigo),
  fecha_inicio date not null,
  fecha_fin date not null
);
create index on public.temporadas (liga);

create table public.equipos (
  id integer primary key,
  nombre text not null,
  nombre_corto text not null
);

create table public.jornadas (
  id integer generated always as identity primary key,
  temporada_id integer not null references public.temporadas (id),
  numero integer not null,
  -- Hasta cuándo se puede elegir equipo.
  limite timestamptz,
  unique (temporada_id, numero)
);

create table public.partidos (
  id integer primary key,
  jornada_id integer not null references public.jornadas (id),
  local_id integer not null references public.equipos (id),
  visitante_id integer not null references public.equipos (id),
  fecha timestamptz not null,
  hora_confirmada boolean not null,
  estado text not null
    check (estado in ('pendiente', 'en_juego', 'terminado', 'aplazado', 'cancelado')),
  goles_local integer,
  goles_visitante integer,
  check (estado <> 'terminado' or (goles_local is not null and goles_visitante is not null))
);
create index on public.partidos (jornada_id);
create index on public.partidos (local_id);
create index on public.partidos (visitante_id);

create table public.grupo_ediciones (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  temporada_id integer not null references public.temporadas (id),
  jornada_inicio_id integer not null references public.jornadas (id),
  permite_empate boolean not null,
  estado text not null default 'activa' check (estado in ('activa', 'terminada')),
  created_at timestamptz not null default now(),
  unique (grupo_id, temporada_id)
);
create index on public.grupo_ediciones (temporada_id);
create index on public.grupo_ediciones (jornada_inicio_id);

create table public.participantes (
  id uuid primary key default gen_random_uuid(),
  edicion_id uuid not null references public.grupo_ediciones (id) on delete cascade,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  estado text not null default 'vivo' check (estado in ('vivo', 'eliminado', 'ganador')),
  -- Número de la jornada en la que falló.
  eliminado_en integer,
  unique (edicion_id, usuario_id)
);
create index on public.participantes (usuario_id);

create table public.selecciones (
  participante_id uuid not null references public.participantes (id) on delete cascade,
  jornada_id integer not null references public.jornadas (id),
  equipo_id integer not null references public.equipos (id),
  resultado text not null default 'pendiente'
    check (resultado in ('pendiente', 'superada', 'fallada')),
  fecha_eleccion timestamptz not null default now(),
  primary key (participante_id, jornada_id),
  unique (participante_id, equipo_id)
);
create index on public.selecciones (jornada_id);
create index on public.selecciones (equipo_id);

-- Quien entra en el grupo antes de la primera hora límite juega la edición;
-- quien sale del grupo deja de jugar.
create function privado.al_entrar_miembro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.participantes (edicion_id, usuario_id)
  select e.id, new.usuario_id
  from public.grupo_ediciones e
  join public.jornadas j on j.id = e.jornada_inicio_id
  where e.grupo_id = new.grupo_id and e.estado = 'activa' and j.limite > now()
  on conflict do nothing;
  return null;
end $$;

create trigger al_entrar_miembro after insert on public.miembros_grupo
for each row execute function privado.al_entrar_miembro();

create function privado.quitar_participante() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.participantes p
  using public.grupo_ediciones e
  where e.id = p.edicion_id and e.grupo_id = old.grupo_id and p.usuario_id = old.usuario_id;
  return null;
end $$;

create trigger quitar_participante after delete on public.miembros_grupo
for each row execute function privado.quitar_participante();

-- Recalcula elecciones, eliminados y ganadores de las ediciones activas.
-- Parte siempre de los resultados, así que una corrección posterior también cuenta.
create function privado.resolver() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_edicion record;
  v_ultima integer;
  v_total integer;
  v_vivos integer;
begin
  perform pg_advisory_xact_lock(hashtext('privado.resolver'));

  update public.selecciones s set resultado = r.resultado
  from (
    select sel.participante_id, sel.jornada_id,
      case
        when m.estado = 'cancelado' then 'superada'
        when m.estado is distinct from 'terminado' then 'pendiente'
        when m.goles_local = m.goles_visitante then
          case when e.permite_empate then 'superada' else 'fallada' end
        when (m.goles_local > m.goles_visitante) = (m.local_id = sel.equipo_id) then 'superada'
        else 'fallada'
      end as resultado
    from public.selecciones sel
    join public.participantes p on p.id = sel.participante_id
    join public.grupo_ediciones e on e.id = p.edicion_id and e.estado = 'activa'
    left join public.partidos m
      on m.jornada_id = sel.jornada_id and sel.equipo_id in (m.local_id, m.visitante_id)
  ) r
  where s.participante_id = r.participante_id and s.jornada_id = r.jornada_id
    and s.resultado <> r.resultado;

  for v_edicion in
    select e.id, e.temporada_id, j.numero as inicio
    from public.grupo_ediciones e
    join public.jornadas j on j.id = e.jornada_inicio_id
    where e.estado = 'activa' and j.limite <= now()
    for update of e
  loop
    -- Falla quien no eligió a tiempo o eligió un equipo que no superó la jornada.
    update public.participantes p set
      eliminado_en = f.numero,
      estado = case when f.numero is null then 'vivo' else 'eliminado' end
    from (
      select pa.id, min(j.numero) filter (
        where s.participante_id is null or s.resultado = 'fallada'
      ) as numero
      from public.participantes pa
      join public.jornadas j on j.temporada_id = v_edicion.temporada_id
        and j.numero >= v_edicion.inicio and j.limite <= now()
      left join public.selecciones s on s.participante_id = pa.id and s.jornada_id = j.id
      where pa.edicion_id = v_edicion.id
      group by pa.id
    ) f
    where p.id = f.id and p.eliminado_en is distinct from f.numero;

    -- No hay ganador mientras quede por jugar un partido que pueda cambiar el final.
    continue when exists (
      select 1 from public.participantes p
      join public.selecciones s on s.participante_id = p.id and s.resultado = 'pendiente'
      join public.jornadas j on j.id = s.jornada_id
      where p.edicion_id = v_edicion.id and j.limite <= now()
        and (p.eliminado_en is null or j.numero < p.eliminado_en)
    );

    select max(numero) into v_ultima from public.jornadas
    where temporada_id = v_edicion.temporada_id and limite <= now();
    select count(*), count(*) filter (where eliminado_en is null) into v_total, v_vivos
    from public.participantes where edicion_id = v_edicion.id;

    -- Termina si queda una persona, si caen todas, si acaba la liga
    -- o si ya se han gastado todos los equipos.
    if v_vivos = 0 or (v_vivos = 1 and v_total > 1)
      or v_ultima >= (
        select least(max(j.numero), v_edicion.inicio - 1 + (
          select count(distinct m.local_id) from public.partidos m
          join public.jornadas jm on jm.id = m.jornada_id
          where jm.temporada_id = v_edicion.temporada_id
        ))
        from public.jornadas j where j.temporada_id = v_edicion.temporada_id
      )
    then
      -- Si caen todas a la vez, ganan las que llegaron más lejos.
      update public.participantes p set estado = 'ganador'
      where p.edicion_id = v_edicion.id and (
        (v_vivos > 0 and p.eliminado_en is null)
        or (v_vivos = 0 and p.eliminado_en = (
          select max(eliminado_en) from public.participantes where edicion_id = v_edicion.id
        ))
      );
      update public.grupo_ediciones set estado = 'terminada' where id = v_edicion.id;
    end if;
  end loop;
end $$;

-- Permisos: el calendario lo ve cualquiera con cuenta; cada edición, su grupo.
-- Las elecciones de los demás no se ven hasta la hora límite.
create function privado.ve_edicion(p_edicion_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.grupo_ediciones e
    where e.id = p_edicion_id and privado.es_miembro(e.grupo_id)
  )
$$;

create function privado.ve_seleccion(p_participante_id uuid, p_jornada_id integer) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.participantes p
    where p.id = p_participante_id and (
      p.usuario_id = (select auth.uid())
      or (
        privado.ve_edicion(p.edicion_id)
        and exists (
          select 1 from public.jornadas j where j.id = p_jornada_id and j.limite <= now()
        )
      )
    )
  )
$$;

alter table public.ligas enable row level security;
alter table public.temporadas enable row level security;
alter table public.equipos enable row level security;
alter table public.jornadas enable row level security;
alter table public.partidos enable row level security;
alter table public.grupo_ediciones enable row level security;
alter table public.participantes enable row level security;
alter table public.selecciones enable row level security;

revoke all on public.ligas, public.temporadas, public.equipos, public.jornadas, public.partidos,
  public.grupo_ediciones, public.participantes, public.selecciones from anon, authenticated;
grant select on public.ligas, public.temporadas, public.equipos, public.jornadas, public.partidos,
  public.grupo_ediciones, public.participantes, public.selecciones to authenticated;
grant select, insert, update, delete on public.ligas, public.temporadas, public.equipos,
  public.jornadas, public.partidos, public.grupo_ediciones, public.participantes,
  public.selecciones to service_role;

create policy "ver ligas" on public.ligas for select to authenticated using (true);
create policy "ver temporadas" on public.temporadas for select to authenticated using (true);
create policy "ver equipos" on public.equipos for select to authenticated using (true);
create policy "ver jornadas" on public.jornadas for select to authenticated using (true);
create policy "ver partidos" on public.partidos for select to authenticated using (true);
create policy "ver las ediciones de mis grupos" on public.grupo_ediciones
for select to authenticated using (privado.es_miembro(grupo_id));
create policy "ver los participantes de mis grupos" on public.participantes
for select to authenticated using (privado.ve_edicion(edicion_id));
create policy "ver mis elecciones y las ya cerradas" on public.selecciones
for select to authenticated using (privado.ve_seleccion(participante_id, jornada_id));

-- Operaciones de la app.
create function public.empezar_edicion(p_grupo_id uuid, p_permite_empate boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_jornada public.jornadas;
  v_id uuid;
begin
  if not exists (
    select 1 from public.miembros_grupo
    where grupo_id = p_grupo_id and usuario_id = auth.uid() and rol = 'admin'
  ) then
    raise exception 'Solo quien administra el grupo puede empezar el juego.';
  end if;
  select * into v_jornada from public.jornadas where limite > now() order by limite limit 1;
  if not found then
    raise exception 'Ahora no hay ninguna jornada por jugar.';
  end if;

  -- Bloquea el grupo para que nadie entre a medias.
  perform 1 from public.grupos where id = p_grupo_id for update;
  insert into public.grupo_ediciones (grupo_id, temporada_id, jornada_inicio_id, permite_empate)
  values (p_grupo_id, v_jornada.temporada_id, v_jornada.id, p_permite_empate)
  on conflict (grupo_id, temporada_id) do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'Este grupo ya tiene un juego esta temporada.';
  end if;
  insert into public.participantes (edicion_id, usuario_id)
  select v_id, usuario_id from public.miembros_grupo where grupo_id = p_grupo_id;
  return v_id;
end $$;

create function public.elegir_equipo(p_edicion_id uuid, p_equipo_id integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_participante uuid;
  v_jornada integer;
begin
  select p.id into v_participante
  from public.participantes p
  join public.grupo_ediciones e on e.id = p.edicion_id
  where e.id = p_edicion_id and e.estado = 'activa'
    and p.usuario_id = auth.uid() and p.estado = 'vivo'
  for update of p;
  if not found then
    raise exception 'Ya no sigues en este juego.';
  end if;

  select j.id into v_jornada
  from public.grupo_ediciones e
  join public.jornadas inicio on inicio.id = e.jornada_inicio_id
  join public.jornadas j on j.temporada_id = e.temporada_id and j.numero >= inicio.numero
  where e.id = p_edicion_id and j.limite > now()
  order by j.limite limit 1;
  if not found then
    raise exception 'Ahora no hay ninguna jornada abierta.';
  end if;

  if not exists (
    select 1 from public.partidos
    where jornada_id = v_jornada and p_equipo_id in (local_id, visitante_id)
      and estado = 'pendiente' and fecha > now()
  ) then
    raise exception 'El partido de ese equipo ya ha empezado o no se juega en esta jornada.';
  end if;
  if exists (
    select 1 from public.selecciones s
    join public.partidos m
      on m.jornada_id = s.jornada_id and s.equipo_id in (m.local_id, m.visitante_id)
    where s.participante_id = v_participante and s.jornada_id = v_jornada
      and (m.estado in ('en_juego', 'terminado') or (m.estado = 'pendiente' and m.fecha <= now()))
  ) then
    raise exception 'El partido del equipo que elegiste ya ha empezado, así que no puedes cambiar.';
  end if;
  if exists (
    select 1 from public.selecciones
    where participante_id = v_participante and equipo_id = p_equipo_id and jornada_id <> v_jornada
  ) then
    raise exception 'Ya has usado ese equipo en otra jornada.';
  end if;

  insert into public.selecciones (participante_id, jornada_id, equipo_id)
  values (v_participante, v_jornada, p_equipo_id)
  on conflict (participante_id, jornada_id)
  do update set equipo_id = excluded.equipo_id, resultado = 'pendiente', fecha_eleccion = now();
end $$;

-- Guarda la respuesta de football-data.org con todos los partidos de una liga.
create function public.actualizar_liga(p_datos jsonb) returns integer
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
  on conflict (id) do update
  set nombre = excluded.nombre, nombre_corto = excluded.nombre_corto;

  insert into public.jornadas (temporada_id, numero)
  select distinct (m -> 'season' ->> 'id')::integer, (m ->> 'matchday')::integer
  from jsonb_array_elements(v_partidos) m
  on conflict (temporada_id, numero) do nothing;

  insert into public.partidos (
    id, jornada_id, local_id, visitante_id, fecha, hora_confirmada,
    estado, goles_local, goles_visitante
  )
  select x.id, j.id, x.local_id, x.visitante_id, x.fecha, x.status <> 'SCHEDULED',
    case
      when x.status in ('FINISHED', 'AWARDED') and x.gl is not null and x.gv is not null
        then 'terminado'
      when x.status in ('SCHEDULED', 'TIMED') then 'pendiente'
      when x.status in ('POSTPONED', 'SUSPENDED') then 'aplazado'
      when x.status = 'CANCELLED' then 'cancelado'
      else 'en_juego'
    end,
    x.gl, x.gv
  from (
    select (m ->> 'id')::integer as id,
      (m -> 'season' ->> 'id')::integer as temporada_id,
      (m ->> 'matchday')::integer as numero,
      (m -> 'homeTeam' ->> 'id')::integer as local_id,
      (m -> 'awayTeam' ->> 'id')::integer as visitante_id,
      (m ->> 'utcDate')::timestamptz as fecha,
      m ->> 'status' as status,
      (m -> 'score' -> 'fullTime' ->> 'home')::integer as gl,
      (m -> 'score' -> 'fullTime' ->> 'away')::integer as gv
    from jsonb_array_elements(v_partidos) m
  ) x
  join public.jornadas j on j.temporada_id = x.temporada_id and j.numero = x.numero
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

-- Tareas automáticas. La dirección del proyecto se guarda en Vault como 'url_proyecto'.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret(gen_random_uuid()::text, 'clave_cron');

create function public.comprobar_clave_cron(p_clave text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from vault.decrypted_secrets
    where name = 'clave_cron' and decrypted_secret = p_clave
  )
$$;

create function privado.pedir_sincronizacion() returns void
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := u.decrypted_secret || '/functions/v1/sincronizar-liga',
    headers := jsonb_build_object('x-clave-cron', c.decrypted_secret),
    timeout_milliseconds := 30000
  )
  from vault.decrypted_secrets u, vault.decrypted_secrets c
  where u.name = 'url_proyecto' and c.name = 'clave_cron'
$$;

select cron.schedule('resolver', '*/5 * * * *', 'select privado.resolver()');
select cron.schedule('sincronizar-liga', '*/15 * * * *', 'select privado.pedir_sincronizacion()');

revoke execute on function
  privado.al_entrar_miembro, privado.quitar_participante, privado.resolver,
  privado.ve_edicion, privado.ve_seleccion, privado.pedir_sincronizacion
from public, anon, authenticated;
grant execute on function privado.ve_edicion, privado.ve_seleccion to authenticated;

revoke execute on function
  public.empezar_edicion, public.elegir_equipo, public.actualizar_liga,
  public.comprobar_clave_cron
from public, anon, authenticated;
grant execute on function public.empezar_edicion, public.elegir_equipo to authenticated;
grant execute on function public.actualizar_liga, public.comprobar_clave_cron to service_role;
