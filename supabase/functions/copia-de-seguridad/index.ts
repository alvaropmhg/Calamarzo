// Guarda una copia de los datos y de las fotos en otro proyecto de Supabase.
// La llama la tarea programada de la base de datos, que se identifica con su propia clave.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';

async function llamar(cliente: SupabaseClient, funcion: string, datos = {}) {
  const { data, error } = await cliente.rpc(funcion, datos);
  if (error) {
    throw new Error(`${funcion}: ${error.message}`);
  }
  return data;
}

Deno.serve(async (peticion) => {
  const app = createClient(
    Deno.env.get('SUPABASE_URL')!,
    JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!)['default']
  );
  try {
    const p_clave = peticion.headers.get('x-clave-cron') ?? '';
    if (!(await llamar(app, 'comprobar_clave_cron', { p_clave }))) {
      return Response.json({ error: 'No autorizado' }, { status: 401 });
    }
    const [destino] = await llamar(app, 'destino_copia');
    if (!destino) {
      return Response.json({ error: 'Falta el destino de las copias' }, { status: 503 });
    }

    const copias = createClient(destino.url, destino.apikey);
    const faltan: { ruta: string; version: string }[] = await llamar(copias, 'guardar_copia', {
      p_clave: destino.clave,
      p_datos: await llamar(app, 'exportar_copia'),
    });
    for (const { ruta, version } of faltan) {
      const { data, error } = await app.storage.from('fotos').download(ruta);
      if (error) {
        throw new Error(`No se pudo leer una foto: ${error.message}`);
      }
      await llamar(copias, 'guardar_foto', {
        p_clave: destino.clave,
        p_ruta: ruta,
        p_version: version,
        p_contenido: encodeBase64(await data.arrayBuffer()),
      });
    }
    await llamar(app, 'copia_hecha');
    return Response.json({ fotos: faltan.length });
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Error interno' }, { status: 500 });
  }
});
