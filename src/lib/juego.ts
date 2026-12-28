import { supabase } from '@/lib/supabase';

/** Un juego con quien participa y lo que ha elegido cada uno. */
export const CAMPOS_EDICION =
  `id, estado, permite_empate, vidas, temporada_id, inicio:jornadas!grupo_ediciones_jornada_inicio_id_fkey(numero),
  grupos(nombre), temporadas(liga, ligas(nombre)),
  participantes(id, usuario_id, estado, eliminado_en, perdonadas, usuarios(nick),
    vuelta:jornadas!participantes_vuelta_id_fkey(numero, limite),
    selecciones(jornada_id, equipo_id, resultado, equipos(nombre_corto), jornadas(numero)))`;

/** Pide el juego más reciente de un grupo y la jornada en la que se puede elegir ahora. */
export async function pedirJuego(grupoId: string) {
  const { data: edicion, error } = await supabase
    .from('grupo_ediciones')
    .select(CAMPOS_EDICION)
    .eq('grupo_id', grupoId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    return { data: null, error };
  }
  if (!edicion) {
    return { data: { edicion: null, jornada: null, elegidos: null }, error: null };
  }

  const [{ data: jornada, error: errorJornada }, { data: elegidos }] = await Promise.all([
    pedirJornadaAbierta(edicion.temporada_id, edicion.inicio.numero),
    supabase.rpc('quien_ha_elegido', { p_edicion_id: edicion.id }),
  ]);
  if (errorJornada) {
    return { data: null, error: errorJornada };
  }
  // Si no se sabe quién ha elegido, el juego se enseña igual, sin decirlo.
  return { data: { edicion, jornada, elegidos }, error: null };
}

const pedirJornadaAbierta = (temporadaId: number, desde: number) =>
  supabase
    .from('jornadas')
    .select(
      `id, numero, limite,
      partidos(id, fecha, hora_confirmada, estado,
        local:equipos!partidos_local_id_fkey(id, nombre_corto),
        visitante:equipos!partidos_visitante_id_fkey(id, nombre_corto))`
    )
    .eq('temporada_id', temporadaId)
    .gte('numero', desde)
    .gt('limite', new Date().toISOString())
    .order('limite')
    .order('fecha', { referencedTable: 'partidos' })
    .limit(1)
    .maybeSingle();

type Juego = NonNullable<Awaited<ReturnType<typeof pedirJuego>>['data']>;
export type Edicion = NonNullable<Juego['edicion']>;
export type Jornada = NonNullable<Juego['jornada']>;
export type Participante = Edicion['participantes'][number];

/** Hasta cuándo puede volver a entrar quien ha caído. null si ya no puede. */
export function plazoVuelta({ vuelta }: Participante) {
  return vuelta?.limite && Date.parse(vuelta.limite) > Date.now() ? vuelta.limite : null;
}

/** Cómo voy en los juegos en marcha de todos mis grupos. */
export const pedirMisJuegos = () => supabase.rpc('mis_juegos');

export type MiJuego = NonNullable<Awaited<ReturnType<typeof pedirMisJuegos>>['data']>[number];

/** Posición en la liga y últimos resultados de cada equipo. */
export const pedirAyuda = (temporadaId: number) =>
  supabase.rpc('ayuda_equipos', { p_temporada_id: temporadaId });

export type Ayuda = NonNullable<Awaited<ReturnType<typeof pedirAyuda>>['data']>[number];
