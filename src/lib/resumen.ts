import { pedirJuego, plazoVuelta, type Edicion, type Participante } from '@/lib/juego';
import { supabase } from '@/lib/supabase';

/** El último juego de un grupo y sus jornadas con el plazo cerrado, de la primera a la última. */
export async function pedirResumen(grupoId: string) {
  const { data: juego, error } = await pedirJuego(grupoId);
  if (error) {
    return { data: null, error };
  }
  const { edicion } = juego;
  if (!edicion) {
    return { data: { edicion: null, jornadas: [] }, error: null };
  }
  const { data, error: errorJornadas } = await supabase
    .from('jornadas')
    .select('id, numero')
    .eq('temporada_id', edicion.temporada_id)
    .gte('numero', edicion.inicio.numero)
    .lte('limite', new Date().toISOString())
    .order('numero');
  if (errorJornadas) {
    return { data: null, error: errorJornadas };
  }
  const fin = edicion.estado === 'terminada' ? ultimaJornada(edicion) : Infinity;
  return { data: { edicion, jornadas: data.filter((j) => j.numero <= fin) }, error: null };
}

/** La jornada en la que terminó un juego. No cuenta lo que alguien ya había elegido para después. */
export const ultimaJornada = ({ participantes }: Edicion) =>
  Math.max(
    ...participantes.flatMap((p) => [
      p.eliminado_en ?? 0,
      ...p.selecciones.filter((s) => s.resultado !== 'pendiente').map((s) => s.jornadas.numero),
    ])
  );

export type Jugada = {
  participante: Participante;
  seleccion: Participante['selecciones'][number] | undefined;
};

/** Reparte a quienes llegaron vivos a una jornada cerrada según lo que les pasó en ella. */
export function repartir(edicion: Edicion, numero: number) {
  const siguen: Jugada[] = [];
  const caen: Jugada[] = [];
  const pendientes: Jugada[] = [];
  for (const participante of edicion.participantes) {
    if (participante.eliminado_en !== null && participante.eliminado_en < numero) {
      continue;
    }
    const seleccion = participante.selecciones.find((s) => s.jornadas.numero === numero);
    const lista =
      seleccion?.resultado === 'superada'
        ? siguen
        : seleccion?.resultado === 'pendiente'
          ? pendientes
          : caen;
    lista.push({ participante, seleccion });
  }
  return { siguen, caen, pendientes };
}

/** El titular de una jornada y una frase que lo explica. */
export function textoResumen(
  { siguen, caen, pendientes }: ReturnType<typeof repartir>,
  ganadores: string[]
) {
  if (ganadores.length > 0) {
    return {
      titulo: ganadores.length === 1 ? `Gana ${ganadores[0]}` : 'Victoria compartida',
      texto:
        ganadores.length === 1
          ? 'Aquí terminó el juego.'
          : `Aquí terminó el juego. Ganan: ${ganadores.join(', ')}.`,
    };
  }
  const quienSigue = siguen.length === 1 ? 'Sigue 1' : `Siguen ${siguen.length}`;
  const quienCae = caen.length === 1 ? 'cae 1' : `caen ${caen.length}`;
  if (pendientes.length > 0) {
    return {
      titulo:
        pendientes.length === 1 ? 'Falta 1 por decidir' : `Faltan ${pendientes.length} por decidir`,
      texto: `De momento: ${quienSigue.toLowerCase()} y ${quienCae}.`,
    };
  }
  if (caen.length === 0) {
    return { titulo: 'No cae nadie', texto: `${quienSigue} en juego.` };
  }
  if (siguen.length === 0) {
    return { titulo: 'Nadie supera la jornada', texto: `En total, ${quienCae}.` };
  }
  return {
    titulo: `${quienSigue} y ${quienCae}`,
    texto: 'Estos son los equipos que eligió cada uno.',
  };
}

export type EtiquetaJugada = { tono: 'bien' | 'mal' | 'oro'; texto: string };

/** Lo que le pasó a una persona en una jornada, si no lo dice ya el grupo en el que sale. */
export function etiquetaDe(
  { participante }: Jugada,
  numero: number,
  gana: boolean
): EtiquetaJugada | null {
  if (gana) {
    return { tono: 'oro', texto: 'Ha ganado' };
  }
  if (participante.perdonadas.includes(numero)) {
    return { tono: 'bien', texto: 'Volvió con una vida' };
  }
  if (participante.eliminado_en !== numero) {
    return null;
  }
  return plazoVuelta(participante)
    ? { tono: 'oro', texto: 'Puede volver' }
    : { tono: 'mal', texto: 'Fuera' };
}
