import { pedirJuego, plazoVuelta, type Edicion, type Participante } from '@/lib/juego';
import { supabase } from '@/lib/supabase';
import { enLista } from '@/lib/textos';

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
  const pierdenVida: Jugada[] = [];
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
          : vidaPerdida(edicion, participante, numero)
            ? pierdenVida
            : caen;
    lista.push({ participante, seleccion });
  }
  return { siguen, caen, pierdenVida, pendientes };
}

export type EquipoElegido = {
  /** undefined en el grupo de quienes no eligieron a tiempo. */
  seleccion: Jugada['seleccion'];
  jugadas: Jugada[];
};

/** Junta a quienes fueron con el mismo equipo: el más elegido, primero; sin equipo, al final. */
export function porEquipo(jugadas: Jugada[]): EquipoElegido[] {
  const equipos = new Map<number | undefined, EquipoElegido>();
  for (const jugada of jugadas) {
    const { seleccion } = jugada;
    const equipo = equipos.get(seleccion?.equipo_id);
    if (equipo) {
      equipo.jugadas.push(jugada);
    } else {
      equipos.set(seleccion?.equipo_id, { seleccion, jugadas: [jugada] });
    }
  }
  const nombre = ({ seleccion }: EquipoElegido) => seleccion?.equipos.nombre_corto ?? '';
  return [...equipos.values()].sort(
    (a, b) =>
      Number(!a.seleccion) - Number(!b.seleccion) ||
      b.jugadas.length - a.jugadas.length ||
      nombre(a).localeCompare(nombre(b), 'es')
  );
}

export type VidaPerdida = {
  /** Si ya ha vuelto a entrar o todavía está a tiempo de hacerlo. */
  haVuelto: boolean;
  /** Las que le quedan sin contar la que pierde en esta jornada. */
  quedan: number;
  total: number;
};

/** La vida que le cuesta una jornada fallada. null si no la falló o si quedó fuera del todo. */
export function vidaPerdida(
  { estado, vidas }: Edicion,
  participante: Participante,
  numero: number
): VidaPerdida | null {
  const haVuelto = participante.perdonadas.includes(numero);
  const puedeVolver =
    estado === 'activa' && participante.eliminado_en === numero && plazoVuelta(participante);
  if (!haVuelto && !puedeVolver) {
    return null;
  }
  const antes = participante.perdonadas.filter((perdonada) => perdonada < numero).length;
  return { haVuelto, quedan: vidas - antes - 1, total: vidas };
}

export function textoVidaPerdida({ haVuelto, quedan }: VidaPerdida) {
  const cuantas = quedan === 1 ? 'le queda 1 vida' : `le quedan ${quedan} vidas`;
  if (haVuelto) {
    return quedan === 0 ? 'No le quedan más vidas' : cuantas.replace('l', 'L');
  }
  return quedan === 0 ? 'Si vuelve, será su última vida' : `Si vuelve, ${cuantas}`;
}

const conMayuscula = (frase: string) => frase.charAt(0).toUpperCase() + frase.slice(1);

/** El titular de una jornada y una frase que lo explica. */
export function textoResumen(
  { siguen, caen, pierdenVida, pendientes }: ReturnType<typeof repartir>,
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
  const contar = (jugadas: Jugada[], uno: string, varios: string) =>
    jugadas.length > 0 ? [jugadas.length === 1 ? uno : varios] : [];
  const quienSigue = contar(siguen, 'sigue 1', `siguen ${siguen.length}`);
  const quienFalla = [
    ...contar(caen, 'cae 1', `caen ${caen.length}`),
    ...contar(pierdenVida, '1 pierde una vida', `${pierdenVida.length} pierden una vida`),
  ];
  if (pendientes.length > 0) {
    const decididos = enLista([...quienSigue, ...quienFalla]);
    return {
      titulo:
        pendientes.length === 1 ? 'Falta 1 por decidir' : `Faltan ${pendientes.length} por decidir`,
      texto: decididos ? `De momento: ${decididos}.` : 'Todavía no se sabe nada de nadie.',
    };
  }
  if (quienFalla.length === 0) {
    return { titulo: 'No cae nadie', texto: `${conMayuscula(enLista(quienSigue))} en juego.` };
  }
  if (siguen.length === 0) {
    return { titulo: 'Nadie supera la jornada', texto: `En total, ${enLista(quienFalla)}.` };
  }
  // Con vidas, los tres datos no caben en el titular.
  if (pierdenVida.length > 0) {
    return {
      titulo: conMayuscula(enLista(quienFalla)),
      texto: `${conMayuscula(enLista(quienSigue))} sin fallar.`,
    };
  }
  return {
    titulo: conMayuscula(enLista([...quienSigue, ...quienFalla])),
    texto: 'Estos son los equipos que eligió cada uno.',
  };
}

/** Lo que me pasó en una jornada. null si ya estaba fuera o no juego. */
export function miResultado(edicion: Edicion, numero: number, usuarioId: string | undefined) {
  const reparto = repartir(edicion, numero);
  const mia = (jugadas: Jugada[]) =>
    jugadas.find(({ participante }) => participante.usuario_id === usuarioId);
  const esFinal = edicion.estado === 'terminada' && numero === ultimaJornada(edicion);
  const todas = Object.values(reparto).flat();
  const jugada = mia(todas);
  if (!jugada) {
    return null;
  }
  const { participante } = jugada;
  if (esFinal && participante.estado === 'ganador') {
    return { jugada, titulo: '¡Has ganado!', cae: false };
  }
  if (mia(reparto.siguen)) {
    // En una jornada antigua, puede que haya caído después.
    const sigue = participante.estado === 'vivo';
    return { jugada, titulo: sigue ? 'Sigues' : 'Superaste la jornada', cae: false };
  }
  if (mia(reparto.pendientes)) {
    return { jugada, titulo: 'Aún no se sabe', cae: false };
  }
  const vida = vidaPerdida(edicion, participante, numero);
  if (vida) {
    const titulo = vida.haVuelto ? 'Perdiste una vida' : 'Has caído, pero puedes volver';
    return { jugada, titulo, cae: !vida.haVuelto };
  }
  return { jugada, titulo: 'Has caído', cae: true };
}

export type EtiquetaJugada = { tono: 'bien' | 'mal' | 'oro'; texto: string };

/** Lo que le pasó a una persona en una jornada, si no lo dice ya el grupo en el que sale. */
export function etiquetaDe(
  edicion: Edicion,
  { participante }: Jugada,
  numero: number,
  gana: boolean
): EtiquetaJugada | null {
  if (gana) {
    return { tono: 'oro', texto: 'Ha ganado' };
  }
  const vida = vidaPerdida(edicion, participante, numero);
  if (vida) {
    return vida.haVuelto
      ? { tono: 'bien', texto: 'Ha vuelto' }
      : { tono: 'oro', texto: 'Puede volver' };
  }
  return participante.eliminado_en === numero ? { tono: 'mal', texto: 'Fuera' } : null;
}
