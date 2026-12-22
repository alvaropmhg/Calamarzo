-- Cada grupo elige su liga y si se puede volver a entrar gastando vidas.
-- El juego que ya está en marcha sigue igual: LaLiga y sin vidas.

-- Una liga nueva se carga antes de enseñarla.
alter table public.ligas add column activa boolean not null default false;
update public.ligas set nombre = 'LaLiga', activa = true where codigo = 'PD';
insert into public.ligas (codigo, nombre) values ('PL', 'Premier League');

drop policy "ver ligas" on public.ligas;
create policy "ver ligas activas" on public.ligas for select to authenticated using (activa);
drop policy "ver temporadas" on public.temporadas;
create policy "ver temporadas de ligas activas" on public.temporadas
for select to authenticated
using (exists (select 1 from public.ligas l where l.codigo = liga and l.activa));

-- Valen para el próximo juego que empiece el grupo.
alter table public.grupos
  add column liga text not null default 'PD' references public.ligas (codigo),
  add column vidas integer not null default 0 check (vidas between 0 and 5);
create index on public.grupos (liga);
grant update (liga, vidas) on public.grupos to authenticated;

alter table public.grupo_ediciones add column vidas integer not null default 0;

alter table public.participantes
  -- Números de las jornadas falladas que ha pagado con una vida.
  add column perdonadas integer[] not null default '{}',
  -- Quien ha caído puede volver hasta el límite de esta jornada.
  add column vuelta_id integer references public.jornadas (id);
create index on public.participantes (vuelta_id);

-- Sigue en juego o todavía está a tiempo de volver.
create function privado.sigue(p public.participantes) returns boolean
language sql stable security definer set search_path = '' as $$
  select p.eliminado_en is null or exists (
    select 1 from public.jornadas j where j.id = p.vuelta_id and j.limite > now()
  )
$$;

create or replace function privado.resolver() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_edicion record;
  v_ultima integer;
  v_fin integer;
  v_proxima integer;
  v_total integer;
  v_siguen integer;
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
    select e.id, e.temporada_id, e.vidas, j.numero as inicio
    from public.grupo_ediciones e
    join public.jornadas j on j.id = e.jornada_inicio_id
    where e.estado = 'activa' and j.limite <= now()
    for update of e
  loop
    -- El juego acaba como muy tarde con la liga o cuando ya se han gastado todos los equipos.
    select least(max(j.numero), v_edicion.inicio - 1 + (
      select count(distinct m.local_id) from public.partidos m
      join public.jornadas jm on jm.id = m.jornada_id
      where jm.temporada_id = v_edicion.temporada_id
    )) into v_fin
    from public.jornadas j where j.temporada_id = v_edicion.temporada_id;

    v_proxima := (
      select id from public.jornadas
      where temporada_id = v_edicion.temporada_id and numero <= v_fin and limite > now()
      order by limite limit 1
    );

    -- Falla quien no eligió a tiempo o eligió un equipo que no superó la jornada,
    -- salvo en las jornadas que ya pagó con una vida. Al caer, quien tiene vidas
    -- puede volver hasta el límite de la jornada siguiente; ese plazo no se renueva.
    update public.participantes p set
      eliminado_en = f.numero,
      vuelta_id = case
        when f.numero is null or cardinality(p.perdonadas) >= v_edicion.vidas then null
        when p.eliminado_en is null then v_proxima
        else p.vuelta_id
      end,
      estado = case when f.numero is null then 'vivo' else 'eliminado' end
    from (
      select pa.id, min(j.numero) filter (
        where (s.participante_id is null or s.resultado = 'fallada')
          and j.numero <> all (pa.perdonadas)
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
    select count(*), count(*) filter (where privado.sigue(p)) into v_total, v_siguen
    from public.participantes p where p.edicion_id = v_edicion.id;

    -- Termina si solo queda una persona con opciones, si caen todas o si no hay más jornadas.
    if v_siguen = 0 or (v_siguen = 1 and v_total > 1) or v_ultima >= v_fin then
      -- Si caen todas a la vez, ganan las que llegaron más lejos.
      update public.participantes p set estado = 'ganador'
      where p.edicion_id = v_edicion.id and (
        (v_siguen > 0 and privado.sigue(p))
        or (v_siguen = 0 and p.eliminado_en = (
          select max(eliminado_en) from public.participantes where edicion_id = v_edicion.id
        ))
      );
      update public.grupo_ediciones set estado = 'terminada' where id = v_edicion.id;
    end if;
  end loop;
end $$;

create function public.volver_a_entrar(p_edicion_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Pone el juego al día y evita que se resuelva a la vez.
  perform privado.resolver();

  update public.participantes p set perdonadas = p.perdonadas || p.eliminado_en
  from public.grupo_ediciones e
  where e.id = p_edicion_id and e.estado = 'activa' and p.edicion_id = e.id
    and p.usuario_id = auth.uid() and p.estado = 'eliminado'
    and cardinality(p.perdonadas) < e.vidas and privado.sigue(p);
  if not found then
    raise exception 'Ya no puedes volver a entrar en este juego.';
  end if;

  perform privado.resolver();
end $$;

create or replace function public.empezar_edicion(p_grupo_id uuid, p_permite_empate boolean)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_grupo public.grupos;
  v_jornada public.jornadas;
  v_id uuid;
begin
  if not exists (
    select 1 from public.miembros_grupo
    where grupo_id = p_grupo_id and usuario_id = auth.uid() and rol = 'admin'
  ) then
    raise exception 'Solo quien administra el grupo puede empezar el juego.';
  end if;

  -- Bloquea el grupo para que nadie entre a medias.
  select * into v_grupo from public.grupos where id = p_grupo_id for update;
  select j.* into v_jornada
  from public.jornadas j
  join public.temporadas t on t.id = j.temporada_id
  where t.liga = v_grupo.liga and j.limite > now()
  order by j.limite limit 1;
  if not found then
    raise exception 'Ahora no hay ninguna jornada por jugar.';
  end if;

  insert into public.grupo_ediciones
    (grupo_id, temporada_id, jornada_inicio_id, permite_empate, vidas)
  values (p_grupo_id, v_jornada.temporada_id, v_jornada.id, p_permite_empate, v_grupo.vidas)
  on conflict (grupo_id) where estado = 'activa' do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'Este grupo ya tiene un juego en marcha.';
  end if;
  insert into public.participantes (edicion_id, usuario_id)
  select v_id, usuario_id from public.miembros_grupo where grupo_id = p_grupo_id;
  return v_id;
end $$;

drop function public.crear_grupo(text, text, text, integer);
create function public.crear_grupo(
  p_nombre text, p_descripcion text, p_tipo text, p_max_participantes integer,
  p_liga text default 'PD', p_vidas integer default 0
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into public.grupos
    (creador_id, nombre, descripcion, tipo, codigo, max_participantes, liga, vidas)
  values (
    auth.uid(), trim(p_nombre), trim(p_descripcion), p_tipo,
    privado.nuevo_codigo(), p_max_participantes, p_liga, p_vidas
  )
  returning id into v_id;
  insert into public.miembros_grupo (grupo_id, usuario_id, rol) values (v_id, auth.uid(), 'admin');
  return v_id;
end $$;

drop function public.grupos_publicos();
create function public.grupos_publicos()
returns table (
  id uuid, nombre text, descripcion text, max_participantes integer, num_miembros bigint,
  liga text, vidas integer
)
language sql stable security definer set search_path = '' as $$
  select g.id, g.nombre, g.descripcion, g.max_participantes,
    (select count(*) from public.miembros_grupo m where m.grupo_id = g.id),
    l.nombre, g.vidas
  from public.grupos g
  join public.ligas l on l.codigo = g.liga
  where g.tipo = 'publico' and not privado.es_miembro(g.id)
  order by g.created_at desc
  limit 50
$$;

-- Añade las vidas gastadas en el juego en marcha; null para quien no lo juega.
drop function public.clasificacion_grupo(uuid);
create function public.clasificacion_grupo(p_grupo_id uuid)
returns table (
  usuario_id uuid, nick text, jugados bigint, ganados bigint, aciertos bigint, fallos bigint,
  vidas integer, vidas_gastadas integer
)
language sql stable set search_path = '' as $$
  select u.id, u.nick,
    count(distinct p.id) filter (where e.estado = 'terminada'),
    count(distinct p.id) filter (where p.estado = 'ganador'),
    count(*) filter (where s.resultado = 'superada'),
    count(*) filter (where s.resultado = 'fallada'),
    max(e.vidas) filter (where e.estado = 'activa' and p.id is not null),
    max(cardinality(p.perdonadas)) filter (where e.estado = 'activa')
  from public.miembros_grupo m
  join public.usuarios u on u.id = m.usuario_id
  left join public.grupo_ediciones e on e.grupo_id = m.grupo_id
  left join public.participantes p on p.edicion_id = e.id and p.usuario_id = m.usuario_id
  left join public.selecciones s on s.participante_id = p.id
  where m.grupo_id = p_grupo_id
  group by u.id, u.nick
  order by 4 desc, 5 desc, 6, 2
$$;

revoke execute on function
  privado.sigue, public.volver_a_entrar, public.crear_grupo, public.grupos_publicos,
  public.clasificacion_grupo
from public, anon, authenticated;
grant execute on function
  public.volver_a_entrar, public.crear_grupo, public.grupos_publicos, public.clasificacion_grupo
to authenticated;
