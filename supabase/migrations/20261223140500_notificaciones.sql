-- Notificaciones en el móvil (Web Push). Cada persona las activa en cada dispositivo y elige cuáles.

-- Los dispositivos de cada persona. La dirección la da el servicio de su navegador.
create table public.suscripciones_push (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  probada_en timestamptz,
  created_at timestamptz not null default now()
);
create index on public.suscripciones_push (usuario_id);
alter table public.suscripciones_push enable row level security;
revoke all on public.suscripciones_push from anon, authenticated;

-- Qué quiere recibir cada persona. Quien no tiene fila usa los valores de serie.
create table public.ajustes_notificaciones (
  usuario_id uuid primary key references public.usuarios (id) on delete cascade,
  recordatorios boolean not null default true,
  resultados boolean not null default true,
  chat boolean not null default false
);
alter table public.ajustes_notificaciones enable row level security;
revoke all on public.ajustes_notificaciones from anon, authenticated;
grant select, insert, update on public.ajustes_notificaciones to authenticated;
create policy "ver mis ajustes de notificaciones" on public.ajustes_notificaciones
for select to authenticated using (usuario_id = (select auth.uid()));
create policy "crear mis ajustes de notificaciones" on public.ajustes_notificaciones
for insert to authenticated with check (usuario_id = (select auth.uid()));
create policy "cambiar mis ajustes de notificaciones" on public.ajustes_notificaciones
for update to authenticated
using (usuario_id = (select auth.uid())) with check (usuario_id = (select auth.uid()));

-- Lo que falta por enviar, una fila por dispositivo. Se borra al enviarlo.
create table public.notificaciones_pendientes (
  id bigint generated always as identity primary key,
  suscripcion_id bigint not null references public.suscripciones_push (id) on delete cascade,
  titulo text not null,
  cuerpo text not null,
  ruta text not null,
  -- Una notificación con la misma etiqueta sustituye a la anterior en el móvil.
  etiqueta text not null,
  caduca_en timestamptz not null,
  intentos integer not null default 0,
  tomada_en timestamptz
);
create index on public.notificaciones_pendientes (suscripcion_id);
alter table public.notificaciones_pendientes enable row level security;
revoke all on public.notificaciones_pendientes from anon, authenticated;

create function public.guardar_suscripcion(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  -- Solo los servicios de los navegadores: nuestro servidor va a llamar a esta dirección.
  if p_endpoint !~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|[a-z0-9-]+\.push\.apple\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/[^[:space:]]+$'
    or length(p_endpoint) > 2000
    or p_p256dh !~ '^[A-Za-z0-9_-]{87}$'
    or p_auth !~ '^[A-Za-z0-9_-]{22}$'
  then
    raise exception 'Este navegador no permite recibir notificaciones.';
  end if;

  -- Si antes lo usaba otra persona, deja de recibir aquí lo suyo.
  delete from public.suscripciones_push
  where endpoint = p_endpoint and usuario_id <> auth.uid();

  insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth;

  delete from public.suscripciones_push
  where usuario_id = auth.uid() and id not in (
    select id from public.suscripciones_push
    where usuario_id = auth.uid() order by id desc limit 10
  );
end $$;

create function public.quitar_suscripcion(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.suscripciones_push where endpoint = p_endpoint and usuario_id = auth.uid()
$$;

-- Las claves con las que nos identificamos ante los navegadores. Las crea la función
-- `enviar-notificaciones` la primera vez y la privada no sale de Supabase.
create function public.clave_publica_push() returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'push_publica'
$$;

create function public.claves_push() returns table (publica text, privada text)
language sql stable security definer set search_path = '' as $$
  select a.decrypted_secret, b.decrypted_secret
  from vault.decrypted_secrets a, vault.decrypted_secrets b
  where a.name = 'push_publica' and b.name = 'push_privada'
$$;

create function public.crear_claves_push(p_publica text, p_privada text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('claves_push'));
  -- Cambiarlas dejaría sin servir las suscripciones que ya hay.
  if not exists (select 1 from vault.decrypted_secrets where name = 'push_publica') then
    perform vault.create_secret(p_publica, 'push_publica');
    perform vault.create_secret(p_privada, 'push_privada');
  end if;
end $$;

create function privado.pedir_envio() returns void
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := u.decrypted_secret || '/functions/v1/enviar-notificaciones',
    headers := jsonb_build_object('x-clave-cron', c.decrypted_secret),
    timeout_milliseconds := 30000
  )
  from vault.decrypted_secrets u, vault.decrypted_secrets c
  where u.name = 'url_proyecto' and c.name = 'clave_cron'
$$;

create function privado.notificar_avisos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notificaciones_pendientes
    (suscripcion_id, titulo, cuerpo, ruta, etiqueta, caduca_en)
  select s.id, t.titulo, n.mensaje,
    case when n.jornada is null
      then '/grupos/ver?id=' || n.grupo_id
      else format('/grupos/jornada?id=%s&jornada=%s', n.grupo_id, n.jornada)
    end,
    'aviso-' || n.id,
    now() + case when n.tipo = 'plazo' then interval '12 hours' else interval '2 days' end
  from nuevos n
  join (values
    ('empieza', 'Empieza el juego', true),
    ('plazo', 'Te queda poco tiempo', true),
    ('superada', '¡Sigues en juego!', false),
    ('caida', 'Has caído', false),
    ('fuera', 'Quedas fuera', false),
    ('ganador', '¡Has ganado!', false)
  ) t (tipo, titulo, recordatorio) on t.tipo = n.tipo
  join public.suscripciones_push s on s.usuario_id = n.usuario_id
  left join public.ajustes_notificaciones a on a.usuario_id = n.usuario_id
  where case when t.recordatorio
    then coalesce(a.recordatorios, true) else coalesce(a.resultados, true) end;
  if found then
    perform privado.pedir_envio();
  end if;
  return null;
exception when others then
  -- El aviso dentro de la app se guarda aunque esto falle.
  raise warning 'No se pudo preparar la notificación: %', sqlerrm;
  return null;
end $$;
create trigger notificar_avisos after insert on public.avisos
referencing new table as nuevos
for each statement execute function privado.notificar_avisos();

create function privado.notificar_mensajes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notificaciones_pendientes
    (suscripcion_id, titulo, cuerpo, ruta, etiqueta, caduca_en)
  select s.id, g.nombre, left(format('%s: %s', u.nick, new.texto), 200),
    format('/grupos/ver?id=%s&seccion=chat', g.id), 'chat-' || g.id, now() + interval '1 day'
  from public.miembros_grupo m
  join public.grupos g on g.id = m.grupo_id
  join public.usuarios u on u.id = new.usuario_id
  join public.ajustes_notificaciones a on a.usuario_id = m.usuario_id and a.chat
  join public.suscripciones_push s on s.usuario_id = m.usuario_id
  where m.grupo_id = new.grupo_id and m.usuario_id <> new.usuario_id
    and not exists (
      select 1 from public.bloqueos b
      where b.bloqueador_id = m.usuario_id and b.bloqueado_id = new.usuario_id
    );
  if found then
    perform privado.pedir_envio();
  end if;
  return null;
exception when others then
  -- El mensaje se guarda aunque esto falle.
  raise warning 'No se pudo preparar la notificación: %', sqlerrm;
  return null;
end $$;
create trigger notificar_mensajes after insert on public.mensajes
for each row execute function privado.notificar_mensajes();

-- Envía una de prueba al propio dispositivo.
create function public.probar_notificacion(p_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_suscripcion public.suscripciones_push;
begin
  select * into v_suscripcion from public.suscripciones_push
  where endpoint = p_endpoint and usuario_id = auth.uid() for update;
  if not found then
    raise exception 'Las notificaciones no están activadas en este dispositivo.';
  end if;
  if v_suscripcion.probada_en > now() - interval '30 seconds' then
    raise exception 'Espera medio minuto para enviar otra.';
  end if;
  update public.suscripciones_push set probada_en = now() where id = v_suscripcion.id;
  insert into public.notificaciones_pendientes
    (suscripcion_id, titulo, cuerpo, ruta, etiqueta, caduca_en)
  values (v_suscripcion.id, 'Todo listo', 'Las notificaciones de Última Ronda funcionan.',
    '/perfil/notificaciones', 'prueba', now() + interval '10 minutes');
  perform privado.pedir_envio();
end $$;

-- Reserva un lote. Si el envío se corta, se puede volver a coger a los 3 minutos.
create function public.tomar_notificaciones() returns table (
  id bigint, suscripcion_id bigint, endpoint text, p256dh text, auth text,
  titulo text, cuerpo text, ruta text, etiqueta text, segundos integer
)
language sql security definer set search_path = '' as $$
  with lote as (
    select n.id from public.notificaciones_pendientes n
    where n.intentos < 3 and n.caduca_en > now()
      and (n.tomada_en is null or n.tomada_en < now() - interval '3 minutes')
    order by n.id
    limit 100
    for update skip locked
  ), tomadas as (
    update public.notificaciones_pendientes n
    set intentos = n.intentos + 1, tomada_en = now()
    from lote where n.id = lote.id
    returning n.*
  )
  select t.id, s.id, s.endpoint, s.p256dh, s.auth, t.titulo, t.cuerpo, t.ruta, t.etiqueta,
    greatest(60, extract(epoch from t.caduca_en - now()))::integer
  from tomadas t
  join public.suscripciones_push s on s.id = t.suscripcion_id
  order by t.id
$$;

-- Borra las enviadas y los dispositivos que ya no existen.
create function public.terminar_notificaciones(p_enviadas bigint[], p_caducadas bigint[])
returns void language sql security definer set search_path = '' as $$
  delete from public.notificaciones_pendientes where id = any (p_enviadas);
  delete from public.suscripciones_push where id = any (p_caducadas);
$$;

-- Vuelve a intentar las que fallaron y olvida las que ya no sirven.
create function privado.repasar_notificaciones() returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notificaciones_pendientes
  where caduca_en <= now() or (intentos >= 3 and tomada_en < now() - interval '3 minutes');
  if exists (
    select 1 from public.notificaciones_pendientes
    where tomada_en is null or tomada_en < now() - interval '3 minutes'
  ) then
    perform privado.pedir_envio();
  end if;
end $$;
select cron.schedule(
  'repasar-notificaciones', '3-59/5 * * * *', 'select privado.repasar_notificaciones()'
);

revoke execute on function
  privado.pedir_envio, privado.notificar_avisos, privado.notificar_mensajes,
  privado.repasar_notificaciones,
  public.guardar_suscripcion, public.quitar_suscripcion, public.clave_publica_push,
  public.claves_push, public.crear_claves_push, public.probar_notificacion,
  public.tomar_notificaciones, public.terminar_notificaciones
from public, anon, authenticated;
grant execute on function
  public.guardar_suscripcion, public.quitar_suscripcion, public.clave_publica_push,
  public.probar_notificacion
to authenticated;
grant execute on function
  public.claves_push, public.crear_claves_push, public.tomar_notificaciones,
  public.terminar_notificaciones
to service_role;
