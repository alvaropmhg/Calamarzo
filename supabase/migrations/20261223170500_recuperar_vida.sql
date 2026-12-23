-- Quien volvió a entrar recupera la vida si después se corrige el resultado y resulta que acertó.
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

  -- Si se corrige un resultado y la jornada queda superada, se recupera la vida que costó.
  update public.participantes p set perdonadas = array(
    select n from unnest(p.perdonadas) n where n <> all (c.numeros)
  )
  from (
    select s.participante_id, array_agg(j.numero) as numeros
    from public.selecciones s
    join public.jornadas j on j.id = s.jornada_id
    where s.resultado = 'superada'
    group by s.participante_id
  ) c, public.grupo_ediciones e
  where c.participante_id = p.id and e.id = p.edicion_id and e.estado = 'activa'
    and p.perdonadas && c.numeros;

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
