import { hora } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';

export const pedirPartidos = (jornadaId: number) =>
  supabase
    .from('partidos')
    .select(
      `id, fecha, hora_confirmada, estado, goles_local, goles_visitante,
      local:equipos!partidos_local_id_fkey(id, nombre_corto),
      visitante:equipos!partidos_visitante_id_fkey(id, nombre_corto)`
    )
    .eq('jornada_id', jornadaId)
    .order('fecha')
    .order('id');

export type Partido = NonNullable<Awaited<ReturnType<typeof pedirPartidos>>['data']>[number];

/** El resultado, la hora o lo que pasa con el partido. */
export function marcador({
  estado,
  fecha,
  hora_confirmada,
  goles_local,
  goles_visitante,
}: Partido) {
  switch (estado) {
    case 'terminado':
      return `${goles_local} - ${goles_visitante}`;
    case 'en_juego':
      return 'En juego';
    case 'aplazado':
      return 'Aplazado';
    case 'cancelado':
      return 'Cancelado';
    default:
      return hora_confirmada ? hora(fecha) : '–';
  }
}
