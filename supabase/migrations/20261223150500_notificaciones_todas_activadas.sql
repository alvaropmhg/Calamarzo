-- Las notificaciones vienen todas encendidas, también las del chat. No cambia lo que ya haya
-- guardado alguien.
alter table public.ajustes_notificaciones alter column chat set default true;

create or replace function privado.notificar_mensajes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notificaciones_pendientes
    (suscripcion_id, titulo, cuerpo, ruta, etiqueta, caduca_en)
  select s.id, g.nombre, left(format('%s: %s', u.nick, new.texto), 200),
    format('/grupos/ver?id=%s&seccion=chat', g.id), 'chat-' || g.id, now() + interval '1 day'
  from public.miembros_grupo m
  join public.grupos g on g.id = m.grupo_id
  join public.usuarios u on u.id = new.usuario_id
  join public.suscripciones_push s on s.usuario_id = m.usuario_id
  left join public.ajustes_notificaciones a on a.usuario_id = m.usuario_id
  where m.grupo_id = new.grupo_id and m.usuario_id <> new.usuario_id and coalesce(a.chat, true)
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
