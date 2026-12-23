-- La jornada de un aviso, para abrir su resumen. Vacía si el aviso lleva a otra pantalla.
alter table public.avisos add column jornada integer;

-- Crea los avisos que falten a partir del estado de los juegos.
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
      format('Empieza el juego en %s. Elige equipo para la jornada %s.', g.nombre, inicio.numero)
        as mensaje,
      null::integer as jornada
    where e.estado = 'activa' and inicio.limite > now()
      and not exists (select 1 from public.selecciones s where s.participante_id = p.id)

    union all
    -- Falta un día o menos para el límite y aún no ha elegido.
    select 'plazo', format('recordatorio:%s:%s', p.id, j.id),
      format('Te queda menos de un día para elegir equipo en %s (jornada %s).', g.nombre, j.numero),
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
      format('Superas la jornada %s con %s y sigues en %s.', j.numero, q.nombre_corto, g.nombre),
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
        'Has caído en la jornada %s en %s. Puedes volver a entrar antes de que cierre la jornada %s.',
        p.eliminado_en, g.nombre, vuelta.numero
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
      format('Quedas fuera en la jornada %s en %s.', p.eliminado_en, g.nombre),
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
