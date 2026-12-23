-- Lo que piden las tiendas a una app con cuentas y chat: aceptar las normas, filtrar palabras,
-- bloquear, denunciar, revisar las denuncias y borrar la cuenta.

-- Normas. Las cuentas nuevas las aceptan al registrarse; las de antes, al entrar en el chat.
alter table public.usuarios add column normas_aceptadas_en timestamptz;

create or replace function privado.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.usuarios (id, nick, normas_aceptadas_en)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nick'), ''),
      'jugador_' || left(replace(new.id::text, '-', ''), 12)
    ),
    case when new.raw_user_meta_data ->> 'normas' = 'true' then now() end
  );
  return new;
end $$;

create function public.aceptar_normas() returns void
language sql security definer set search_path = '' as $$
  update public.usuarios set normas_aceptadas_en = now()
  where id = (select auth.uid()) and normas_aceptadas_en is null
$$;

-- Filtro de insultos de odio. Se guardan en minúsculas y sin tildes.
create table privado.palabras_prohibidas (palabra text primary key);
insert into privado.palabras_prohibidas (palabra) values
  ('sudaca'), ('negrata'), ('moraco'), ('maricon'), ('bujarra'), ('mongolo'), ('nigger'),
  ('faggot'), ('puto negro'), ('puta negra'), ('puto moro'), ('puta mora'), ('hitler');

create function privado.tiene_palabras_prohibidas(p_texto text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from privado.palabras_prohibidas
    where strpos(translate(lower(p_texto), 'áéíóúàèìòùü', 'aeiouaeiouu'), palabra) > 0
  )
$$;

-- Revisa las columnas que se le indican al crear cada disparador.
create function privado.filtrar_palabras() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_columna text;
begin
  foreach v_columna in array tg_argv loop
    if privado.tiene_palabras_prohibidas(to_jsonb(new) ->> v_columna) then
      raise exception 'Hay palabras que no permiten las normas. Escríbelo de otra forma.';
    end if;
  end loop;
  return new;
end $$;

create trigger filtrar_palabras before insert or update of texto on public.mensajes
for each row execute function privado.filtrar_palabras('texto');
create trigger filtrar_palabras before insert or update of nick on public.usuarios
for each row execute function privado.filtrar_palabras('nick');
create trigger filtrar_palabras before insert or update of nombre, descripcion on public.grupos
for each row execute function privado.filtrar_palabras('nombre', 'descripcion');

create or replace function public.nick_disponible(p_nick text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not privado.tiene_palabras_prohibidas(p_nick)
    and not exists (select 1 from public.usuarios where lower(nick) = lower(trim(p_nick)))
$$;

create or replace function privado.limitar_mensajes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.usuarios where id = new.usuario_id and normas_aceptadas_en is null
  ) then
    raise exception 'Antes de escribir tienes que aceptar las normas. Recarga la página.';
  end if;
  if (
    select count(*) from public.mensajes
    where usuario_id = new.usuario_id and created_at > now() - interval '1 minute'
  ) >= 20 then
    raise exception 'Has enviado muchos mensajes seguidos. Espera un minuto.';
  end if;
  return new;
end $$;

-- Bloqueos. Quien bloquea deja de recibir los mensajes de la otra persona en todos los grupos.
create table public.bloqueos (
  bloqueador_id uuid not null references public.usuarios (id) on delete cascade,
  bloqueado_id uuid not null references public.usuarios (id) on delete cascade,
  -- El que tenía al bloquear: puede que ya no compartan grupo.
  nick text not null,
  created_at timestamptz not null default now(),
  primary key (bloqueador_id, bloqueado_id),
  check (bloqueador_id <> bloqueado_id)
);
create index on public.bloqueos (bloqueado_id);

alter table public.bloqueos enable row level security;
revoke all on public.bloqueos from anon, authenticated;
grant select, delete on public.bloqueos to authenticated;
grant select, insert, update, delete on public.bloqueos to service_role;
create policy "ver a quién he bloqueado" on public.bloqueos
for select to authenticated using (bloqueador_id = (select auth.uid()));
create policy "desbloquear" on public.bloqueos
for delete to authenticated using (bloqueador_id = (select auth.uid()));

create function public.bloquear(p_usuario_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- También quien se fue del grupo y dejó mensajes que todavía veo.
  if p_usuario_id = auth.uid() or not (
    privado.comparte_grupo(p_usuario_id)
    or exists (
      select 1 from public.mensajes
      where usuario_id = p_usuario_id and privado.es_miembro(grupo_id)
    )
  ) then
    raise exception 'No puedes bloquear a esa persona.';
  end if;
  insert into public.bloqueos (bloqueador_id, bloqueado_id, nick)
  select auth.uid(), id, nick from public.usuarios where id = p_usuario_id
  on conflict do nothing;
end $$;

drop policy "leer el chat de mis grupos" on public.mensajes;
create policy "leer el chat de mis grupos" on public.mensajes
for select to authenticated
using (
  privado.es_miembro(grupo_id)
  and usuario_id not in (
    select bloqueado_id from public.bloqueos where bloqueador_id = (select auth.uid())
  )
);

-- Denuncias. Las revisa quien esté en `moderadores`, que se rellena a mano.
create table public.moderadores (
  usuario_id uuid primary key references public.usuarios (id) on delete cascade
);
alter table public.moderadores enable row level security;
revoke all on public.moderadores from anon, authenticated;
grant select on public.moderadores to authenticated;
grant select, insert, update, delete on public.moderadores to service_role;
create policy "saber si modero" on public.moderadores
for select to authenticated using (usuario_id = (select auth.uid()));

-- Sin persona denunciada, la denuncia es del grupo.
create table public.denuncias (
  id bigint generated always as identity primary key,
  denunciante_id uuid references public.usuarios (id) on delete set null,
  denunciado_id uuid references public.usuarios (id) on delete cascade,
  grupo_id uuid references public.grupos (id) on delete set null,
  mensaje_id bigint,
  -- Copia del mensaje, porque su autor puede borrarlo.
  texto text,
  motivo text not null
    check (motivo in ('insultos', 'odio', 'sexual', 'perfil', 'engano', 'otro')),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'revisada')),
  created_at timestamptz not null default now()
);
create index on public.denuncias (denunciante_id);
create index on public.denuncias (denunciado_id);
create index on public.denuncias (grupo_id);

-- La app las lee y las resuelve con funciones.
alter table public.denuncias enable row level security;
revoke all on public.denuncias from anon, authenticated;
grant select, insert, update, delete on public.denuncias to service_role;

alter table public.avisos drop constraint avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check check (
  tipo in (
    'empieza', 'plazo', 'superada', 'caida', 'fuera', 'ganador', 'logro', 'denuncia', 'revisada'
  )
);

create function public.denunciar(
  p_grupo_id uuid, p_motivo text, p_usuario_id uuid default null, p_mensaje_id bigint default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_mensaje public.mensajes;
  v_denunciado uuid := p_usuario_id;
  v_id bigint;
begin
  if not privado.es_miembro(p_grupo_id) then
    raise exception 'Ya no estás en ese grupo.';
  end if;
  if p_mensaje_id is not null then
    select * into v_mensaje from public.mensajes where id = p_mensaje_id and grupo_id = p_grupo_id;
    if not found then
      raise exception 'Ese mensaje ya no existe.';
    end if;
    v_denunciado := v_mensaje.usuario_id;
  elsif p_usuario_id is not null and not exists (
    select 1 from public.miembros_grupo where grupo_id = p_grupo_id and usuario_id = p_usuario_id
  ) then
    raise exception 'Esa persona ya no está en el grupo.';
  end if;
  if v_denunciado = auth.uid() then
    raise exception 'No puedes denunciarte.';
  end if;
  if exists (
    select 1 from public.denuncias
    where denunciante_id = auth.uid() and estado = 'pendiente' and grupo_id = p_grupo_id
      and denunciado_id is not distinct from v_denunciado
      and mensaje_id is not distinct from p_mensaje_id
  ) then
    raise exception 'Ya lo has denunciado. Lo estamos revisando.';
  end if;
  if (
    select count(*) from public.denuncias
    where denunciante_id = auth.uid() and created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'Has enviado muchas denuncias hoy. Prueba mañana.';
  end if;

  insert into public.denuncias (
    denunciante_id, denunciado_id, grupo_id, mensaje_id, texto, motivo
  ) values (auth.uid(), v_denunciado, p_grupo_id, p_mensaje_id, v_mensaje.texto, p_motivo)
  returning id into v_id;
  insert into public.avisos (usuario_id, tipo, clave, mensaje)
  select usuario_id, 'denuncia', format('denuncia:%s:%s', v_id, usuario_id),
    'Hay una denuncia nueva por revisar.'
  from public.moderadores;
end $$;

create function privado.es_moderador() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.moderadores where usuario_id = (select auth.uid()))
$$;

create function public.denuncias_pendientes()
returns table (
  id bigint, created_at timestamptz, motivo text, texto text, mensaje_id bigint,
  denunciado_id uuid, denunciado text, denunciante text, grupo_id uuid, grupo text,
  descripcion text
)
language sql stable security definer set search_path = '' as $$
  select d.id, d.created_at, d.motivo, d.texto, d.mensaje_id, d.denunciado_id, u.nick, a.nick,
    d.grupo_id, g.nombre, g.descripcion
  from public.denuncias d
  left join public.usuarios u on u.id = d.denunciado_id
  left join public.usuarios a on a.id = d.denunciante_id
  left join public.grupos g on g.id = d.grupo_id
  where d.estado = 'pendiente' and privado.es_moderador()
  order by d.id
  limit 100
$$;

-- Las fotos las quita antes la app: desde SQL no se pueden borrar.
create function public.resolver_denuncia(p_id bigint, p_accion text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_denuncia public.denuncias;
begin
  if not privado.es_moderador() then
    raise exception 'Solo quien modera puede resolver denuncias.';
  end if;
  select * into v_denuncia from public.denuncias
  where id = p_id and estado = 'pendiente' for update;
  if not found then
    raise exception 'Esa denuncia ya está resuelta.';
  end if;

  if p_accion = 'borrar_mensaje' then
    delete from public.mensajes where id = v_denuncia.mensaje_id;
  elsif p_accion = 'restablecer_perfil' and v_denuncia.denunciado_id is not null then
    update public.usuarios
    set nick = 'jugador_' || left(replace(gen_random_uuid()::text, '-', ''), 12)
    where id = v_denuncia.denunciado_id;
  elsif p_accion = 'eliminar_grupo' and v_denuncia.grupo_id is not null
    and v_denuncia.denunciado_id is null then
    delete from public.grupos where id = v_denuncia.grupo_id;
  elsif p_accion = 'suspender' and v_denuncia.denunciado_id is not null then
    if exists (select 1 from public.moderadores where usuario_id = v_denuncia.denunciado_id) then
      raise exception 'No se puede suspender a quien modera.';
    end if;
    -- No puede volver a entrar. Lo que tuviera abierto se cierra en menos de una hora.
    update auth.users set banned_until = now() + interval '100 years'
    where id = v_denuncia.denunciado_id;
    delete from auth.sessions where user_id = v_denuncia.denunciado_id;
    delete from public.mensajes where usuario_id = v_denuncia.denunciado_id;
    delete from public.miembros_grupo where usuario_id = v_denuncia.denunciado_id;
  elsif p_accion <> 'descartar' then
    raise exception 'Esa acción no vale para esta denuncia.';
  end if;

  -- Cierra también las demás denuncias de lo mismo.
  with cerradas as (
    update public.denuncias set estado = 'revisada'
    where id = p_id or (
      estado = 'pendiente' and p_accion <> 'descartar'
      and case p_accion
        when 'borrar_mensaje' then mensaje_id = v_denuncia.mensaje_id
        when 'suspender' then denunciado_id = v_denuncia.denunciado_id
        when 'eliminar_grupo' then grupo_id = v_denuncia.grupo_id and denunciado_id is null
        else false
      end
    )
    returning id, denunciante_id
  )
  insert into public.avisos (usuario_id, tipo, clave, mensaje)
  select denunciante_id, 'revisada', 'revisada:' || id,
    'Hemos revisado tu denuncia. Gracias por avisar.'
  from cerradas where denunciante_id is not null
  on conflict (clave) do nothing;
end $$;

-- Una cuenta suspendida no entra en grupos mientras le dure la sesión abierta.
create function privado.comprobar_suspension() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users where id = new.usuario_id and banned_until > now()) then
    raise exception 'Tu cuenta está suspendida.';
  end if;
  return new;
end $$;
create trigger comprobar_suspension before insert on public.miembros_grupo
for each row execute function privado.comprobar_suspension();

-- Quien modera ve y quita la foto de una denuncia pendiente.
create function privado.modera_foto(p_ruta text) returns boolean
language sql stable security definer set search_path = '' as $$
  select privado.es_moderador() and exists (
    select 1 from public.denuncias
    where estado = 'pendiente' and (
      denunciado_id = privado.id_de_foto(p_ruta, 'usuarios')
      or (denunciado_id is null and grupo_id = privado.id_de_foto(p_ruta, 'grupos'))
    )
  )
$$;
create policy "ver fotos denunciadas" on storage.objects
for select to authenticated using (bucket_id = 'fotos' and privado.modera_foto(name));
create policy "quitar fotos denunciadas" on storage.objects
for delete to authenticated using (bucket_id = 'fotos' and privado.modera_foto(name));

-- Las denuncias se guardan un año como mucho.
select cron.schedule(
  'borrar-denuncias-antiguas', '30 4 * * *',
  $$delete from public.denuncias where created_at < now() - interval '1 year'$$
);

-- Borrar la cuenta. Con ella se va todo lo suyo: perfil, elecciones, mensajes, logros y avisos.
-- El grupo que administra pasa a quien lleve más tiempo; si no queda nadie, se borra.
create function public.eliminar_mi_cuenta() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid := auth.uid();
begin
  -- La app pide la contraseña justo antes, y eso abre una sesión nueva.
  if not exists (
    select 1 from auth.sessions
    where id = (auth.jwt() ->> 'session_id')::uuid and user_id = v_id
      and created_at > now() - interval '10 minutes'
  ) then
    raise exception 'Vuelve a escribir tu contraseña para eliminar la cuenta.';
  end if;
  if exists (select 1 from public.moderadores where usuario_id = v_id)
    and (select count(*) from public.moderadores) = 1 then
    raise exception 'Eres la única persona que revisa las denuncias. Antes tiene que haber otra.';
  end if;
  -- Después ya nadie tendría permiso para borrarlas.
  if exists (
    select 1 from storage.objects
    where bucket_id = 'fotos' and (
      name = 'usuarios/' || v_id || '.jpg'
      or name in (
        select 'grupos/' || m.grupo_id || '.jpg' from public.miembros_grupo m
        where m.usuario_id = v_id and not exists (
          select 1 from public.miembros_grupo o
          where o.grupo_id = m.grupo_id and o.usuario_id <> v_id
        )
      )
    )
  ) then
    raise exception 'No se han podido borrar tus fotos. Prueba otra vez.';
  end if;
  delete from auth.users where id = v_id;
end $$;

revoke execute on function
  privado.tiene_palabras_prohibidas, privado.filtrar_palabras, privado.comprobar_suspension,
  privado.es_moderador, privado.modera_foto, public.aceptar_normas, public.bloquear,
  public.denunciar, public.denuncias_pendientes, public.resolver_denuncia,
  public.eliminar_mi_cuenta
from public, anon, authenticated;
grant execute on function
  privado.modera_foto, public.aceptar_normas, public.bloquear, public.denunciar,
  public.denuncias_pendientes, public.resolver_denuncia, public.eliminar_mi_cuenta
to authenticated;
