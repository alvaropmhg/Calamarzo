// Trae los partidos de cada liga de football-data.org y los guarda en la base de datos.
// La llama la tarea programada de la base de datos, que se identifica con su propia clave.
import { createClient } from 'npm:@supabase/supabase-js@2';

const API = 'https://api.football-data.org/v4/competitions';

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

  const { data: ligas, error: errorLigas } = await supabase.from('ligas').select('codigo');
  if (errorLigas) {
    console.error('No se pudieron leer las ligas:', errorLigas.message);
    return Response.json({ error: 'No se pudieron leer las ligas' }, { status: 500 });
  }

  // Si falla una liga, las demás se guardan igual.
  const partidos: Record<string, number> = {};
  const fallos: string[] = [];
  for (const { codigo } of ligas) {
    try {
      const respuesta = await fetch(`${API}/${codigo}/matches`, {
        headers: { 'X-Auth-Token': token },
      });
      if (!respuesta.ok) {
        throw new Error(`football-data.org: ${respuesta.status} ${await respuesta.text()}`);
      }
      const { data, error } = await supabase.rpc('actualizar_liga', {
        p_datos: await respuesta.json(),
      });
      if (error) {
        throw new Error(error.message);
      }
      partidos[codigo] = data;
    } catch (error) {
      console.error(`No se pudo actualizar ${codigo}:`, error);
      fallos.push(codigo);
    }
  }
  return Response.json({ partidos, fallos }, { status: fallos.length > 0 ? 502 : 200 });
});
