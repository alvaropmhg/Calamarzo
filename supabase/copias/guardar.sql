-- Va en el proyecto de Supabase que guarda las copias, no en el de la app.
-- Nadie puede leer las copias por la API: solo se ven desde el panel de Supabase.
create extension if not exists pg_cron;
create schema copias;

create table copias.copias (
  id bigint generated always as identity primary key,
  creada timestamptz not null default now(),
  datos jsonb not null
);
create index on copias.copias (creada);

-- Cada foto se guarda una vez por versión.
create table copias.fotos (
  ruta text not null,
  version timestamptz not null,
  contenido bytea not null,
  -- La última copia en la que seguía existiendo.
  vista_en timestamptz not null default now(),
  primary key (ruta, version)
);

-- La huella SHA-256 de la clave con la que se identifica la app. La clave no está aquí.
create table copias.acceso (huella bytea primary key);

create function copias.comprobar(p_clave text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from copias.acceso where huella = sha256(convert_to(p_clave, 'UTF8'))
  ) then
    raise exception 'No autorizado';
  end if;
end $$;

-- Guarda una copia y devuelve las fotos que faltan.
create function public.guardar_copia(p_clave text, p_datos jsonb)
returns table (ruta text, version timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform copias.comprobar(p_clave);
  insert into copias.copias (datos) values (p_datos);
  update copias.fotos f set vista_en = now()
  from jsonb_to_recordset(p_datos -> 'fotos') x (ruta text, version timestamptz)
  where f.ruta = x.ruta and f.version = x.version;
  return query
    select x.ruta, x.version
    from jsonb_to_recordset(p_datos -> 'fotos') x (ruta text, version timestamptz)
    where not exists (
      select 1 from copias.fotos f where f.ruta = x.ruta and f.version = x.version
    );
end $$;

create function public.guardar_foto(
  p_clave text, p_ruta text, p_version timestamptz, p_contenido text
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform copias.comprobar(p_clave);
  insert into copias.fotos (ruta, version, contenido)
  values (p_ruta, p_version, decode(p_contenido, 'base64'))
  on conflict do nothing;
end $$;

-- Todas las de los últimos 3 días, una al día hasta los 30 y ninguna más antigua.
create function copias.limpiar() returns void
language sql security definer set search_path = '' as $$
  delete from copias.copias c
  where c.creada < now() - interval '30 days'
    or (c.creada < now() - interval '3 days' and exists (
      select 1 from copias.copias o
      where o.creada < c.creada and o.creada::date = c.creada::date
    ));
  delete from copias.fotos where vista_en < now() - interval '30 days';
$$;

revoke execute on all functions in schema copias from public, anon, authenticated;
revoke execute on function public.guardar_copia, public.guardar_foto from public, authenticated;
grant execute on function public.guardar_copia, public.guardar_foto to anon;

select cron.schedule('limpiar', '40 * * * *', 'select copias.limpiar()');
