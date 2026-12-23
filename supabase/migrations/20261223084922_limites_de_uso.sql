-- Frenos para que una cuenta no pueda llenar la base de datos de mensajes o de grupos.
create function privado.limitar_mensajes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (
    select count(*) from public.mensajes
    where usuario_id = new.usuario_id and created_at > now() - interval '1 minute'
  ) >= 20 then
    raise exception 'Has enviado muchos mensajes seguidos. Espera un minuto.';
  end if;
  return new;
end $$;

create trigger limitar_mensajes before insert on public.mensajes
for each row execute function privado.limitar_mensajes();

create function privado.limitar_grupos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (
    select count(*) from public.grupos
    where creador_id = new.creador_id and created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'Hoy ya has creado 10 grupos. Prueba mañana.';
  end if;
  return new;
end $$;

create trigger limitar_grupos before insert on public.grupos
for each row execute function privado.limitar_grupos();

revoke execute on function privado.limitar_mensajes, privado.limitar_grupos
from public, anon, authenticated;
