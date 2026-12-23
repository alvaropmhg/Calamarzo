import { pedirJuego, type Edicion, type Participante } from '@/lib/juego';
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
