-- Usuarios, grupos y miembros.
-- El email y la contraseña los guarda Supabase Auth en auth.users.

create schema privado;
revoke all on schema privado from public;
grant usage on schema privado to authenticated;

create table public.usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  nick text not null check (nick ~ '^[[:alnum:]_.-]{3,20}$'),
  created_at timestamptz not null default now()
);
create unique index usuarios_nick_unico on public.usuarios (lower(nick));

create table public.grupos (
  id uuid primary key default gen_random_uuid(),
  creador_id uuid references public.usuarios (id) on delete set null,
  nombre text not null check (char_length(nombre) between 3 and 50),
  descripcion text not null default '' check (char_length(descripcion) <= 300),
  tipo text not null check (tipo in ('publico', 'privado')),
  codigo text not null unique,
  max_participantes integer not null check (max_participantes between 2 and 500),
  created_at timestamptz not null default now()
);
create index on public.grupos (creador_id);

create table public.miembros_grupo (
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  rol text not null default 'miembro' check (rol in ('admin', 'miembro')),
  fecha_union timestamptz not null default now(),
  primary key (grupo_id, usuario_id)
);
create index on public.miembros_grupo (usuario_id);

-- Crea el perfil al registrarse.
create function privado.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.usuarios (id, nick)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nick'), ''),
      'jugador_' || left(replace(new.id::text, '-', ''), 12)
    )
  );
  return new;
end $$;

create trigger crear_perfil after insert on auth.users
for each row execute function privado.crear_perfil();

-- Al irse un miembro, el grupo vacío se borra y el que se queda sin
-- administrador pasa al miembro más antiguo.
create function privado.al_salir_miembro() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.grupos where id = old.grupo_id for update;
  if not found then
    return null;
  end if;

  if not exists (select 1 from public.miembros_grupo where grupo_id = old.grupo_id) then
    delete from public.grupos where id = old.grupo_id;
  elsif not exists (
    select 1 from public.miembros_grupo where grupo_id = old.grupo_id and rol = 'admin'
  ) then
    update public.miembros_grupo set rol = 'admin'
    where grupo_id = old.grupo_id and usuario_id = (
      select usuario_id from public.miembros_grupo
      where grupo_id = old.grupo_id
      order by fecha_union, usuario_id
      limit 1
    );
  end if;
  return null;
end $$;

create trigger al_salir_miembro after delete on public.miembros_grupo
for each row execute function privado.al_salir_miembro();

-- Funciones para los permisos. Evitan que las políticas se llamen a sí mismas.
create function privado.es_miembro(p_grupo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembros_grupo
    where grupo_id = p_grupo_id and usuario_id = (select auth.uid())
  )
$$;

create function privado.comparte_grupo(p_usuario_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.miembros_grupo yo
    join public.miembros_grupo otro using (grupo_id)
    where yo.usuario_id = (select auth.uid()) and otro.usuario_id = p_usuario_id
  )
$$;

-- Permisos: cada persona ve su perfil, sus grupos y a sus compañeros.
-- Crear grupos y unirse solo se puede con las funciones de más abajo.
alter table public.usuarios enable row level security;
alter table public.grupos enable row level security;
alter table public.miembros_grupo enable row level security;

revoke all on public.usuarios, public.grupos, public.miembros_grupo from anon, authenticated;
grant select on public.usuarios, public.grupos to authenticated;
grant select, delete on public.miembros_grupo to authenticated;
grant select, insert, update, delete
  on public.usuarios, public.grupos, public.miembros_grupo to service_role;

create policy "ver mi perfil y mis compañeros" on public.usuarios
for select to authenticated
using (id = (select auth.uid()) or privado.comparte_grupo(id));

create policy "ver mis grupos" on public.grupos
for select to authenticated using (privado.es_miembro(id));

create policy "ver los miembros de mis grupos" on public.miembros_grupo
for select to authenticated using (privado.es_miembro(grupo_id));

create policy "salir de un grupo" on public.miembros_grupo
for delete to authenticated using (usuario_id = (select auth.uid()));

-- Operaciones de la app.
create function public.nick_disponible(p_nick text) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.usuarios where lower(nick) = lower(trim(p_nick)))
$$;

-- 8 caracteres al azar, sin 0, 1, I ni O para que no se confundan.
create function privado.nuevo_codigo() returns text
language sql volatile set search_path = '' as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', (get_byte(azar.bytes, i) & 31) + 1, 1), ''
  )
  from (select uuid_send(gen_random_uuid()) as bytes) azar,
    unnest(array[0, 1, 2, 3, 4, 5, 9, 10]) as i
$$;

create function privado.unir(p_grupo public.grupos) returns void
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.miembros_grupo
    where grupo_id = p_grupo.id and usuario_id = auth.uid()
  ) then
    return;
  end if;
  if (select count(*) from public.miembros_grupo where grupo_id = p_grupo.id)
    >= p_grupo.max_participantes then
    raise exception 'El grupo está completo.';
  end if;
  insert into public.miembros_grupo (grupo_id, usuario_id) values (p_grupo.id, auth.uid());
end $$;

create function public.crear_grupo(
  p_nombre text, p_descripcion text, p_tipo text, p_max_participantes integer
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  insert into public.grupos (creador_id, nombre, descripcion, tipo, codigo, max_participantes)
  values (
    auth.uid(), trim(p_nombre), trim(p_descripcion), p_tipo,
    privado.nuevo_codigo(), p_max_participantes
  )
  returning id into v_id;
  insert into public.miembros_grupo (grupo_id, usuario_id, rol) values (v_id, auth.uid(), 'admin');
  return v_id;
end $$;

create function public.unirse_con_codigo(p_codigo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_grupo public.grupos;
begin
  -- El bloqueo evita superar el máximo si dos personas entran a la vez.
  select * into v_grupo from public.grupos where codigo = upper(trim(p_codigo)) for update;
  if not found then
    raise exception 'No hay ningún grupo con ese código.';
  end if;
  perform privado.unir(v_grupo);
  return v_grupo.id;
end $$;

create function public.unirse_a_grupo_publico(p_grupo_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_grupo public.grupos;
begin
  select * into v_grupo from public.grupos
  where id = p_grupo_id and tipo = 'publico' for update;
  if not found then
    raise exception 'Ese grupo ya no está disponible.';
  end if;
  perform privado.unir(v_grupo);
  return v_grupo.id;
end $$;

-- Grupos públicos en los que aún no estoy. No devuelve el código.
create function public.grupos_publicos()
returns table (
  id uuid, nombre text, descripcion text, max_participantes integer, num_miembros bigint
)
language sql stable security definer set search_path = '' as $$
  select g.id, g.nombre, g.descripcion, g.max_participantes,
    (select count(*) from public.miembros_grupo m where m.grupo_id = g.id)
  from public.grupos g
  where g.tipo = 'publico' and not privado.es_miembro(g.id)
  order by g.created_at desc
  limit 50
$$;

revoke execute on all functions in schema privado from public, anon, authenticated;
grant execute on function privado.es_miembro, privado.comparte_grupo to authenticated;

revoke execute on function
  public.nick_disponible, public.crear_grupo, public.unirse_con_codigo,
  public.unirse_a_grupo_publico, public.grupos_publicos
from public, anon, authenticated;
grant execute on function public.nick_disponible to anon, authenticated;
grant execute on function
  public.crear_grupo, public.unirse_con_codigo,
  public.unirse_a_grupo_publico, public.grupos_publicos
to authenticated;
