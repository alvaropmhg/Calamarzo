-- Quien administra un grupo puede echar a un miembro y cambiar el código.

-- Las personas expulsadas no pueden volver, ni con un código nuevo ni si el grupo es público.
create table public.expulsados (
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  -- El que tenía al salir: quien administra ya no puede ver su perfil.
  nick text not null,
  created_at timestamptz not null default now(),
  primary key (grupo_id, usuario_id)
);
create index on public.expulsados (usuario_id);

alter table public.expulsados enable row level security;
revoke all on public.expulsados from anon, authenticated;
grant select, delete on public.expulsados to authenticated;
grant select, insert, update, delete on public.expulsados to service_role;

create policy "ver a quién he echado" on public.expulsados
for select to authenticated using (privado.es_admin(grupo_id));
create policy "dejar que alguien vuelva" on public.expulsados
for delete to authenticated using (privado.es_admin(grupo_id));

create function public.cambiar_codigo(p_grupo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_admin(p_grupo_id) then
    raise exception 'Solo quien administra el grupo puede cambiar el código.';
  end if;
  update public.grupos set codigo = privado.nuevo_codigo() where id = p_grupo_id;
end $$;

-- Sale también del juego en marcha. El código cambia para que no entre con otra cuenta.
create function public.echar_del_grupo(p_grupo_id uuid, p_usuario_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not privado.es_admin(p_grupo_id) then
    raise exception 'Solo quien administra el grupo puede echar a alguien.';
  end if;
  if p_usuario_id = auth.uid() then
    raise exception 'Para irte tú, usa «Salir del grupo».';
  end if;
  -- Cambiar el código bloquea el grupo, así que nadie entra con el antiguo a medias.
  perform public.cambiar_codigo(p_grupo_id);
  insert into public.expulsados (grupo_id, usuario_id, nick)
  select p_grupo_id, u.id, u.nick
  from public.miembros_grupo m
  join public.usuarios u on u.id = m.usuario_id
  where m.grupo_id = p_grupo_id and m.usuario_id = p_usuario_id;
  if not found then
    raise exception 'Esa persona ya no está en el grupo.';
  end if;
  delete from public.miembros_grupo where grupo_id = p_grupo_id and usuario_id = p_usuario_id;
end $$;

create or replace function privado.unir(p_grupo public.grupos) returns void
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.miembros_grupo
    where grupo_id = p_grupo.id and usuario_id = auth.uid()
  ) then
    return;
  end if;
  if exists (
    select 1 from public.expulsados
    where grupo_id = p_grupo.id and usuario_id = auth.uid()
  ) then
    raise exception 'No puedes entrar en este grupo. Habla con quien lo administra.';
  end if;
  if (select count(*) from public.miembros_grupo where grupo_id = p_grupo.id)
    >= p_grupo.max_participantes then
    raise exception 'El grupo está completo.';
  end if;
  insert into public.miembros_grupo (grupo_id, usuario_id) values (p_grupo.id, auth.uid());
end $$;

create or replace function public.grupos_publicos()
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
    and not exists (
      select 1 from public.expulsados x
      where x.grupo_id = g.id and x.usuario_id = (select auth.uid())
    )
  order by g.created_at desc
  limit 50
$$;

revoke execute on function public.cambiar_codigo, public.echar_del_grupo
from public, anon, authenticated;
grant execute on function public.cambiar_codigo, public.echar_del_grupo to authenticated;
