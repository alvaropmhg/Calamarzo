// Trae los partidos de LaLiga de football-data.org y los guarda en la base de datos.
// La llama la tarea programada de la base de datos, que se identifica con su propia clave.
import { createClient } from 'npm:@supabase/supabase-js@2';

const PARTIDOS = 'https://api.football-data.org/v4/competitions/PD/matches';

Deno.serve(async (peticion) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!)['default']
  );

  const { data: autorizada, error: errorClave } = await supabase.rpc('comprobar_clave_cron', {
    p_clave: peticion.headers.get('x-clave-cron') ?? '',
  });
  if (errorClave) {
    console.error('No se pudo comprobar la clave:', errorClave.message);
    return Response.json({ error: 'Error interno' }, { status: 500 });
  }
  if (!autorizada) {
    return Response.json({ error: 'No autorizado' }, { status: 401 });
  }

  const token = Deno.env.get('FOOTBALL_DATA_TOKEN');
  if (!token) {
    return Response.json({ error: 'Falta FOOTBALL_DATA_TOKEN' }, { status: 503 });
  }

  const respuesta = await fetch(PARTIDOS, { headers: { 'X-Auth-Token': token } });
  if (!respuesta.ok) {
    console.error('football-data.org respondió', respuesta.status, await respuesta.text());
    return Response.json({ error: `football-data.org: ${respuesta.status}` }, { status: 502 });
  }

  const { data: partidos, error } = await supabase.rpc('actualizar_liga', {
    p_datos: await respuesta.json(),
  });
  if (error) {
    console.error('No se pudieron guardar los partidos:', error.message);
    return Response.json({ error: 'No se pudieron guardar los partidos' }, { status: 500 });
  }
  return Response.json({ partidos });
});
