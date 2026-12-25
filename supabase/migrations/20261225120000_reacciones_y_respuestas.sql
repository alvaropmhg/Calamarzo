-- Responder a un mensaje del chat y reaccionar con un emoji.

-- Si se borra el original, la respuesta se queda como un mensaje normal.
alter table public.mensajes add column responde_a bigint
  references public.mensajes (id) on delete set null;
create index on public.mensajes (responde_a) where responde_a is not null;
grant insert (responde_a) on public.mensajes to authenticated;

-- El grupo de un mensaje, o nada si no lo puedo leer.
create function privado.grupo_de_mensaje(p_mensaje_id bigint) returns uuid
language sql stable security definer set search_path = '' as $$
  select grupo_id from public.mensajes
  where id = p_mensaje_id and privado.es_miembro(grupo_id)
    and usuario_id not in (
      select bloqueado_id from public.bloqueos where bloqueador_id = (select auth.uid())
    )
$$;
revoke execute on function privado.grupo_de_mensaje from public, anon, authenticated;
grant execute on function privado.grupo_de_mensaje to authenticated;

-- Solo se responde a un mensaje del mismo grupo.
drop policy "escribir en el chat de mis grupos" on public.mensajes;
create policy "escribir en el chat de mis grupos" on public.mensajes
for insert to authenticated
with check (
  usuario_id = (select auth.uid())
  and privado.es_miembro(grupo_id)
  and (responde_a is null or privado.grupo_de_mensaje(responde_a) = grupo_id)
);

-- Con el grupo en la clave, la reacción siempre es del grupo de su mensaje.
alter table public.mensajes add constraint mensajes_grupo_id_id_key unique (grupo_id, id);

-- Una reacción por persona y mensaje. Los emojis son los de `REACCIONES` en src/lib/chat.ts.
create table public.reacciones (
  -- Tiempo real envía a todo el mundo la clave de lo borrado: así no dice de quién era.
  id bigint generated always as identity primary key,
  grupo_id uuid not null,
  mensaje_id bigint not null,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  emoji text not null check (emoji in ('👍', '❤️', '😂', '😮', '😢', '🦑')),
  created_at timestamptz not null default now(),
  unique (mensaje_id, usuario_id),
  constraint reacciones_mensaje_fkey foreign key (grupo_id, mensaje_id)
    references public.mensajes (grupo_id, id) on delete cascade
);
create index on public.reacciones (grupo_id, mensaje_id);
create index on public.reacciones (usuario_id);

-- Se cambian con la función `reaccionar`.
alter table public.reacciones enable row level security;
revoke all on public.reacciones from anon, authenticated;
grant select on public.reacciones to authenticated;
grant select, insert, update, delete on public.reacciones to service_role;

create policy "ver las reacciones de mis grupos" on public.reacciones
for select to authenticated
using (
  privado.es_miembro(grupo_id)
  and usuario_id not in (
    select bloqueado_id from public.bloqueos where bloqueador_id = (select auth.uid())
  )
);

-- Pone o cambia mi reacción. Sin emoji, la quita.
create function public.reaccionar(p_mensaje_id bigint, p_emoji text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_grupo_id uuid := privado.grupo_de_mensaje(p_mensaje_id);
begin
  if v_grupo_id is null then
    raise exception 'Ese mensaje ya no existe.';
  end if;
  if p_emoji is null then
    delete from public.reacciones where mensaje_id = p_mensaje_id and usuario_id = auth.uid();
  else
    insert into public.reacciones (grupo_id, mensaje_id, usuario_id, emoji)
    values (v_grupo_id, p_mensaje_id, auth.uid(), p_emoji)
    on conflict (mensaje_id, usuario_id) do update set emoji = excluded.emoji;
  end if;
end $$;

revoke execute on function public.reaccionar from public, anon, authenticated;
grant execute on function public.reaccionar to authenticated;

-- Para que las reacciones lleguen al momento.
alter publication supabase_realtime add table public.reacciones;
