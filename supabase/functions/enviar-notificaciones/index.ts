// Envía las notificaciones pendientes a los móviles con Web Push.
// La llama la base de datos, que se identifica con su propia clave.
import { createClient } from 'npm:@supabase/supabase-js@2';
import * as webpush from 'npm:web-push@4.0.0';

const CONTACTO = 'mailto:ultimarondasupport@gmail.com';
/** Deja margen antes del límite de Supabase; lo que quede se envía en el siguiente repaso. */
const TIEMPO_MAXIMO = 60_000;

type Notificacion = {
  id: number;
  suscripcion_id: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  titulo: string;
  cuerpo: string;
  ruta: string;
  etiqueta: string;
  segundos: number;
};

Deno.serve(async (peticion) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!)['default']
  );
  const llamar = async (funcion: string, datos = {}) => {
    const { data, error } = await supabase.rpc(funcion, datos);
    if (error) {
      throw new Error(`${funcion}: ${error.message}`);
    }
    return data;
  };

  try {
    const clave = peticion.headers.get('x-clave-cron') ?? '';
    if (!(await llamar('comprobar_clave_cron', { p_clave: clave }))) {
      return Response.json({ error: 'No autorizado' }, { status: 401 });
    }

    let [claves] = await llamar('claves_push');
    if (!claves) {
      const nuevas = webpush.generateVAPIDKeys();
      await llamar('crear_claves_push', {
        p_publica: nuevas.publicKey,
        p_privada: nuevas.privateKey,
      });
      // Otra llamada a la vez puede haber creado las suyas antes.
      [claves] = await llamar('claves_push');
    }

    /** Devuelve qué ha pasado: enviada, el dispositivo ya no existe o hay que repetirla. */
    const enviar = async (n: Notificacion) => {
      try {
        const { endpoint, method, headers, body } = webpush.generateRequestDetails(
          { endpoint: n.endpoint, keys: { p256dh: n.p256dh, auth: n.auth } },
          JSON.stringify({
            titulo: n.titulo,
            cuerpo: n.cuerpo,
            ruta: n.ruta,
            etiqueta: n.etiqueta,
          }),
          {
            vapidDetails: {
              subject: CONTACTO,
              publicKey: claves.publica,
              privateKey: claves.privada,
            },
            TTL: n.segundos,
            urgency: 'high',
          }
        );
        const respuesta = await fetch(endpoint, {
          method,
          headers,
          body,
          redirect: 'error',
          signal: AbortSignal.timeout(10_000),
        });
        const texto = await respuesta.text();
        if (respuesta.ok) {
          return 'enviada';
        }
        if (respuesta.status === 404 || respuesta.status === 410) {
          return 'caducada';
        }
        // Sin la dirección del dispositivo: con ella se le podrían enviar notificaciones.
        console.error(`Notificación ${n.id}: ${respuesta.status} ${texto.slice(0, 200)}`);
      } catch (error) {
        console.error(`Notificación ${n.id}: ${error instanceof Error ? error.name : 'fallo'}`);
      }
      return 'repetir';
    };

    const cuenta = { enviada: 0, caducada: 0, repetir: 0 };
    const inicio = Date.now();
    while (Date.now() - inicio < TIEMPO_MAXIMO) {
      const lote: Notificacion[] = await llamar('tomar_notificaciones');
      if (lote.length === 0) {
        break;
      }
      const resultados = await Promise.all(lote.map(enviar));
      resultados.forEach((resultado) => cuenta[resultado]++);
      await llamar('terminar_notificaciones', {
        p_enviadas: lote.filter((_, i) => resultados[i] === 'enviada').map((n) => n.id),
        p_caducadas: lote
          .filter((_, i) => resultados[i] === 'caducada')
          .map((n) => n.suscripcion_id),
      });
    }
    return Response.json(cuenta);
  } catch (error) {
    console.error(error);
    return Response.json({ error: 'Error interno' }, { status: 500 });
  }
});
