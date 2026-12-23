import { supabase } from '@/lib/supabase';

/** Lo que se escribe en el formulario de un grupo. */
export type DatosGrupo = {
  nombre: string;
  descripcion: string;
  maximo: string;
  publico: boolean;
  /** Código de la liga del próximo juego. */
  liga: string;
  /** Veces que cada jugador puede volver a entrar. Con 0 no hay segunda oportunidad. */
  vidas: number;
};

export const MAX_VIDAS = 5;

/** Por ejemplo: "1 vida" o "3 vidas". */
export const textoVidas = (vidas: number) => `${vidas} ${vidas === 1 ? 'vida' : 'vidas'}`;

/** Las ligas que puede elegir un grupo. */
export const pedirLigas = () => supabase.from('ligas').select('codigo, nombre').order('nombre');

/** La base de datos aplica los mismos límites. Devuelve un mensaje si algo no vale. */
export function revisarGrupo({ nombre, maximo }: DatosGrupo) {
  const max = Number(maximo);
  if (nombre.trim().length < 3) {
    return 'El nombre debe tener al menos 3 letras.';
  }
  if (!Number.isInteger(max) || max < 2 || max > 500) {
    return 'El máximo de jugadores debe estar entre 2 y 500.';
  }
  return null;
}

/** Pide un grupo con sus miembros. La lista llega vacía si no existe o no soy miembro. */
export const pedirGrupo = (id: string, usuarioId: string) =>
  supabase
    .from('grupos')
    .select(
      'id, nombre, descripcion, tipo, codigo, max_participantes, liga, vidas, ligas(nombre), miembros_grupo(usuario_id, rol, usuarios(nick)), grupo_ediciones(id, estado, vidas, permite_empate, inicio:jornadas!grupo_ediciones_jornada_inicio_id_fkey(limite), mio:participantes(usuario_id, estado, perdonadas, vuelta:jornadas!participantes_vuelta_id_fkey(limite)))'
    )
    .eq('id', id)
    .eq('grupo_ediciones.mio.usuario_id', usuarioId)
    .order('fecha_union', { referencedTable: 'miembros_grupo' });

export type Grupo = NonNullable<Awaited<ReturnType<typeof pedirGrupo>>['data']>[number];

type EdicionConVidas = Pick<Grupo['grupo_ediciones'][number], 'estado' | 'vidas' | 'mio'>;

export type MisVidas = { quedan: number; total: number };

/** Las vidas de quien mira en el juego en marcha. null si se juega sin ellas o ya no sigue. */
export function misVidas(ediciones: EdicionConVidas[]): MisVidas | null {
  const edicion = ediciones.find(({ estado }) => estado === 'activa');
  const yo = edicion?.mio[0];
  if (!edicion || !yo || edicion.vidas === 0) {
    return null;
  }
  const limite = yo.vuelta?.limite;
  if (yo.estado !== 'vivo' && !(limite && Date.parse(limite) > Date.now())) {
    return null;
  }
  return { quedan: edicion.vidas - yo.perdonadas.length, total: edicion.vidas };
}

/** El juego en marcha y, si su primera jornada no ha cerrado, hasta cuándo se cambian sus reglas. */
export function juegoEnMarcha(grupo: Grupo) {
  const juego = grupo.grupo_ediciones.find((edicion) => edicion.estado === 'activa');
  const limite = juego?.inicio.limite;
  const plazoReglas = limite && Date.parse(limite) > Date.now() ? limite : null;
  return juego ? { ...juego, plazoReglas } : null;
}
