-- Un grupo puede empezar otro juego cuando acaba el anterior, aunque sea la misma temporada.

alter table public.grupo_ediciones
  drop constraint grupo_ediciones_grupo_id_temporada_id_key;
create index on public.grupo_ediciones (grupo_id);
create unique index grupo_ediciones_una_activa
  on public.grupo_ediciones (grupo_id) where estado = 'activa';

create or replace function public.empezar_edicion(p_grupo_id uuid, p_permite_empate boolean)
returns uuid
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
  on conflict (grupo_id) where estado = 'activa' do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'Este grupo ya tiene un juego en marcha.';
  end if;
  insert into public.participantes (edicion_id, usuario_id)
  select v_id, usuario_id from public.miembros_grupo where grupo_id = p_grupo_id;
  return v_id;
end $$;
