-- Chat de cada grupo.
create table public.mensajes (
  id bigint generated always as identity primary key,
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  texto text not null check (texto ~ '\S' and char_length(texto) <= 500),
  created_at timestamptz not null default now()
);
create index on public.mensajes (grupo_id, id desc);
create index on public.mensajes (usuario_id);

create function privado.es_admin(p_grupo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.miembros_grupo
    where grupo_id = p_grupo_id and usuario_id = (select auth.uid()) and rol = 'admin'
  )
$$;
revoke execute on function privado.es_admin from public, anon, authenticated;
grant execute on function privado.es_admin to authenticated;

alter table public.mensajes enable row level security;
revoke all on public.mensajes from anon, authenticated;
grant select, delete on public.mensajes to authenticated;
-- La fecha y el id los pone siempre la base de datos.
grant insert (grupo_id, usuario_id, texto) on public.mensajes to authenticated;
grant select, insert, update, delete on public.mensajes to service_role;

create policy "leer el chat de mis grupos" on public.mensajes
for select to authenticated using (privado.es_miembro(grupo_id));

create policy "escribir en el chat de mis grupos" on public.mensajes
for insert to authenticated
with check (usuario_id = (select auth.uid()) and privado.es_miembro(grupo_id));

-- Cada persona borra lo suyo; quien administra el grupo, cualquier mensaje.
create policy "borrar mensajes" on public.mensajes
for delete to authenticated
using (
  (usuario_id = (select auth.uid()) and privado.es_miembro(grupo_id))
  or privado.es_admin(grupo_id)
);

-- Para que los mensajes lleguen al momento.
alter publication supabase_realtime add table public.mensajes;
