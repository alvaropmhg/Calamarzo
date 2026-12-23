-- Devuelve los datos de una copia a un proyecto con las migraciones aplicadas y sin usuarios.
create function privado.restaurar(p_datos jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_tabla text;
  v_filas jsonb;
  v_columnas text;
  v_id text;
begin
  if exists (select 1 from auth.users) then
    raise exception 'Este proyecto ya tiene usuarios.';
  end if;
  -- Sin disparadores: no hay que volver a crear perfiles ni enviar avisos.
  set local session_replication_role = replica;

  for v_tabla, v_filas in select * from jsonb_each(p_datos -> 'tablas') loop
    -- Las migraciones ya ponen algunas filas, como los logros.
    execute format('delete from %s', v_tabla);
    select string_agg(quote_ident(attname), ', ' order by attnum),
      max(attname) filter (where attidentity <> '')
    into v_columnas, v_id
    from pg_catalog.pg_attribute
    where attrelid = v_tabla::regclass and attnum > 0 and not attisdropped and attgenerated = '';
    execute format(
      'insert into %1$s (%2$s) overriding system value
       select %2$s from jsonb_populate_recordset(null::%1$s, $1)', v_tabla, v_columnas
    ) using v_filas;
    if v_id is not null then
      execute format(
        'select setval(pg_get_serial_sequence(%1$L, %2$L), coalesce(max(%2$I), 0) + 1, false) from %1$s',
        v_tabla, v_id
      );
    end if;
  end loop;
  set local session_replication_role = origin;
end $$;
revoke execute on function privado.restaurar from public, anon, authenticated;
