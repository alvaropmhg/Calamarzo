import { nombreJornada, rondaDe, tituloJornada } from '@/lib/jornadas';
import { CAMPOS_EDICION, type Edicion, type Participante } from '@/lib/juego';
import { ultimaJornada } from '@/lib/resumen';
import { supabase } from '@/lib/supabase';
import { enLista } from '@/lib/textos';

/** Los juegos terminados de un grupo, del más reciente al más antiguo. */
export const pedirHistorial = (grupoId: string) =>
  supabase
    .from('grupo_ediciones')
    .select(
      `id, inicio:jornadas!grupo_ediciones_jornada_inicio_id_fkey(limite),
      temporadas(ligas(nombre)), participantes(usuario_id, estado, usuarios(nick))`
    )
    .eq('grupo_id', grupoId)
    .eq('estado', 'terminada')
    .order('created_at', { ascending: false });

export type JuegoAnterior = NonNullable<
  Awaited<ReturnType<typeof pedirHistorial>>['data']
>[number];

/** Un juego terminado. La lista llega vacía si no existe, si sigue en marcha o si no soy del grupo. */
export const pedirJuegoTerminado = (edicionId: string) =>
  supabase
    .from('grupo_ediciones')
    .select(CAMPOS_EDICION)
    .eq('id', edicionId)
    .eq('estado', 'terminada');

/** Con más, la frase no cabría en un titular. */
const MAX_NOMBRES = 3;

/** Por ejemplo: "Ganó Marta", "Ganaron Marta y Luis" o "Ganaron 5 personas". */
export function textoGanadores(
  participantes: JuegoAnterior['participantes'],
  usuarioId: string | undefined
) {
  const ganadores = participantes.filter((p) => p.estado === 'ganador');
  const yo = ganadores.some((p) => p.usuario_id === usuarioId);
  if (ganadores.length === 0) {
    // Quien sale del grupo se borra también de sus juegos.
    return 'Quien ganó ya no está en el grupo';
  }
  if (ganadores.length === 1) {
    return yo ? 'Ganaste tú' : `Ganó ${ganadores[0].usuarios.nick}`;
  }
  if (ganadores.length > MAX_NOMBRES) {
    return yo ? `Ganaste con ${ganadores.length - 1} más` : `Ganaron ${ganadores.length} personas`;
  }
  const nicks = ganadores.filter((p) => p.usuario_id !== usuarioId).map((p) => p.usuarios.nick);
  return yo ? `Ganaste con ${enLista(nicks)}` : `Ganaron ${enLista(nicks)}`;
}

/** Por ejemplo: "Jornada 17", "Jornadas 17 a 21" o "De la jornada 7 a la final". */
export function textoJornadas(edicion: Edicion) {
  const desde = edicion.inicio.numero;
  const hasta = Math.max(desde, ultimaJornada(edicion));
  const { liga } = edicion.temporadas;
  if (desde === hasta) {
    return tituloJornada(liga, desde);
  }
  if (rondaDe(liga, hasta)) {
    return `De la ${nombreJornada(liga, desde)} a la ${nombreJornada(liga, hasta)}`;
  }
  return `Jornadas\u00a0${desde}\u00a0a\u00a0${hasta}`;
}

/** Quien ganó y quien cayó en cada jornada, de la última a la primera. */
export function porJornada({ participantes }: Edicion) {
  const caidos = new Map<number, Participante[]>();
  for (const participante of participantes) {
    const { estado, eliminado_en: jornada } = participante;
    if (estado !== 'ganador' && jornada !== null) {
      caidos.set(jornada, [...(caidos.get(jornada) ?? []), participante]);
    }
  }
  return {
    ganadores: participantes.filter((p) => p.estado === 'ganador'),
    caidos: [...caidos]
      .map(([jornada, quienes]) => ({ jornada, quienes }))
      .sort((a, b) => b.jornada - a.jornada),
  };
}
