-- Copia de seguridad cada 6 horas en otro proyecto de Supabase. Lo que hay allí está en
-- supabase/copias. En Vault: 'copia_url', 'copia_apikey' y 'copia_clave'.

-- Todo lo necesario para recuperar la app, menos las fotos: de ellas solo va la lista.
-- Es «stable» para que todas las tablas salgan del mismo instante.
create function public.exportar_copia() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_tabla text;
  v_filas jsonb;
  v_tablas jsonb := '{}';
begin
  for v_tabla in
    select format('%I.%I', schemaname, tablename) from pg_catalog.pg_tables
    where (schemaname = 'public' and tablename <> 'notificaciones_pendientes')
      or (schemaname = 'auth' and tablename in ('users', 'identities'))
    order by 1
  loop
    execute format('select coalesce(jsonb_agg(to_jsonb(t)), ''[]'') from %s t', v_tabla)
      into v_filas;
    v_tablas := v_tablas || jsonb_build_object(v_tabla, v_filas);
  end loop;
  return jsonb_build_object(
    'tablas', v_tablas,
    'fotos', (
      select coalesce(jsonb_agg(jsonb_build_object('ruta', name, 'version', updated_at)), '[]')
      from storage.objects where bucket_id = 'fotos'
    )
  );
end $$;

create function public.destino_copia() returns table (url text, apikey text, clave text)
language sql stable security definer set search_path = '' as $$
  select u.decrypted_secret, a.decrypted_secret, c.decrypted_secret
  from vault.decrypted_secrets u, vault.decrypted_secrets a, vault.decrypted_secrets c
  where u.name = 'copia_url' and a.name = 'copia_apikey' and c.name = 'copia_clave'
$$;

create table privado.estado_copia (
  unica boolean primary key default true check (unica),
  hecha_en timestamptz not null default now(),
  avisada_en timestamptz
);
insert into privado.estado_copia default values;

create function public.copia_hecha() returns void
language sql security definer set search_path = '' as $$
  update privado.estado_copia set hecha_en = now(), avisada_en = null where unica
$$;

create function privado.pedir_copia() returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := u.decrypted_secret || '/functions/v1/copia-de-seguridad',
    headers := jsonb_build_object('x-clave-cron', c.decrypted_secret),
    timeout_milliseconds := 120000
  )
  from vault.decrypted_secrets u, vault.decrypted_secrets c
  where u.name = 'url_proyecto' and c.name = 'clave_cron';

  -- Si lleva más de un día sin hacerse, se avisa a quien modera, una vez al día.
  update privado.estado_copia set avisada_en = now()
  where hecha_en < now() - interval '1 day'
    and (avisada_en is null or avisada_en < now() - interval '1 day');
  if found then
    insert into public.notificaciones_pendientes
      (suscripcion_id, titulo, cuerpo, ruta, etiqueta, caduca_en)
    select s.id, 'La copia de seguridad falla', 'Lleva más de un día sin hacerse. Hay que revisarla.',
      '/perfil', 'copia', now() + interval '1 day'
    from public.moderadores m
    join public.suscripciones_push s on s.usuario_id = m.usuario_id;
    perform privado.pedir_envio();
  end if;
end $$;

revoke execute on function
  public.exportar_copia, public.destino_copia, public.copia_hecha, privado.pedir_copia
from public, anon, authenticated;
grant execute on function
  public.exportar_copia, public.destino_copia, public.copia_hecha
to service_role;

select cron.schedule('copia-de-seguridad', '17 3,9,15,21 * * *', 'select privado.pedir_copia()');
