import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { CabeceraOscura } from '@/components/cabecera-oscura';
import { Camiseta } from '@/components/camiseta';
import { ConFoto } from '@/components/con-foto';
import { Cargando, Vacio } from '@/components/estado';
import { Etiqueta } from '@/components/etiqueta';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { SelectorJornada } from '@/components/selector-jornada';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { rutaFoto } from '@/lib/fotos';
import { plazoVuelta, type Edicion } from '@/lib/juego';
import { marcador, pedirPartidos, type Partido } from '@/lib/partidos';
import { pedirResumen, repartir, ultimaJornada, type Jugada } from '@/lib/resumen';
import { useSesion } from '@/lib/sesion';

export function generateMetadata(): Metadata {
  return { title: 'Resumen de la jornada | Última Ronda' };
}

export default function ResumenScreen() {
  const { id = '', jornada: pedida } = useLocalSearchParams<{ id?: string; jornada?: string }>();
  const pedir = useCallback(() => pedirResumen(id), [id]);
  const { datos, error } = useConsulta(pedir, `resumen:${id}`);

  if (!datos) {
    return <Pantalla>{error ? <MensajeError>{error}</MensajeError> : <Cargando />}</Pantalla>;
  }
  const { edicion, jornadas } = datos;
  if (!edicion || jornadas.length === 0) {
    return (
      <Pantalla>
        <MensajeError>{error}</MensajeError>
        <Vacio
          icono="reloj"
          titulo="Aún no hay resumen"
          texto="Aparecerá cuando cierre el plazo de la primera jornada del juego."
        />
      </Pantalla>
    );
  }

  const encontrada = jornadas.findIndex((j) => j.numero === Number(pedida));
  const posicion = encontrada === -1 ? jornadas.length - 1 : encontrada;
  const jornada = jornadas[posicion];
  // La jornada va en la dirección, para no perderla al recargar la página.
  const irA = (nueva: number) =>
    jornadas[nueva] && (() => router.setParams({ jornada: String(jornadas[nueva].numero) }));

  return (
    <Pantalla>
      <MensajeError>{error}</MensajeError>
      <SelectorJornada
        numero={jornada.numero}
        onAnterior={irA(posicion - 1)}
        onSiguiente={irA(posicion + 1)}
      />
      <Resumen key={jornada.id} edicion={edicion} jornada={jornada} />
      {/* Lo exigen las condiciones de football-data.org. */}
      <ThemedText type="small" themeColor="textSecondary">
        Football data provided by the Football-Data.org API
      </ThemedText>
    </Pantalla>
  );
}

function textoResumen(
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

type ResumenProps = { edicion: Edicion; jornada: { id: number; numero: number } };

function Resumen({ edicion, jornada }: ResumenProps) {
  const pedir = useCallback(() => pedirPartidos(jornada.id), [jornada.id]);
  const { datos: partidos, error } = useConsulta(pedir, `partidos:${jornada.id}`);
  const { fotos } = useFotos(edicion.participantes.map((p) => rutaFoto('usuarios', p.usuario_id)));

  const reparto = repartir(edicion, jornada.numero);
  const esFinal = edicion.estado === 'terminada' && jornada.numero === ultimaJornada(edicion);
  const ganadores = edicion.participantes.filter((p) => esFinal && p.estado === 'ganador');
  const { titulo, texto } = textoResumen(
    reparto,
    ganadores.map((p) => p.usuarios.nick)
  );
  const secciones = [
    { titulo: 'Siguen', jugadas: reparto.siguen },
    { titulo: 'Por decidir', jugadas: reparto.pendientes },
    { titulo: 'Caen', jugadas: reparto.caen },
  ];

  return (
    <>
      <CabeceraOscura>
        <ThemedText type="small" themeColor="primary" style={styles.sobre}>
          {edicion.temporadas.ligas.nombre}
        </ThemedText>
        <ThemedText type="subtitle" role="heading" aria-level={2} themeColor="onInk">
          {titulo}
        </ThemedText>
        <ThemedText themeColor="onInkSecondary" style={styles.texto}>
          {texto}
        </ThemedText>
      </CabeceraOscura>
      <MensajeError>{error}</MensajeError>
      {secciones.map(
        ({ titulo: seccion, jugadas }) =>
          jugadas.length > 0 && (
            <Tarjeta key={seccion} titulo={`${seccion} (${jugadas.length})`}>
              {jugadas.map((jugada) => (
                <FilaJugada
                  key={jugada.participante.id}
                  jugada={jugada}
                  numero={jornada.numero}
                  gana={ganadores.includes(jugada.participante)}
                  partido={partidos?.find(
                    ({ local, visitante }) =>
                      jugada.seleccion?.equipo_id === local.id ||
                      jugada.seleccion?.equipo_id === visitante.id
                  )}
                  foto={fotos[rutaFoto('usuarios', jugada.participante.usuario_id)]}
                />
              ))}
            </Tarjeta>
          )
      )}
    </>
  );
}

type FilaJugadaProps = {
  jugada: Jugada;
  numero: number;
  gana: boolean;
  partido?: Partido;
  foto?: string;
};

function FilaJugada({ jugada, numero, gana, partido, foto }: FilaJugadaProps) {
  const { sesion } = useSesion();
  const { participante, seleccion } = jugada;
  const { nick } = participante.usuarios;
  return (
    <View style={styles.fila}>
      <ConFoto uri={foto} nombre={nick}>
        <ThemedText>
          {nick}
          {participante.usuario_id === sesion?.user.id && ' (tú)'}
        </ThemedText>
        {seleccion ? (
          <View style={styles.equipo}>
            <Camiseta equipoId={seleccion.equipo_id} lado={20} />
            <ThemedText type="smallBold" style={styles.nombre}>
              {seleccion.equipos.nombre_corto}
            </ThemedText>
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            No eligió equipo a tiempo
          </ThemedText>
        )}
        {partido && (
          <ThemedText type="small" themeColor="textSecondary">
            {partido.estado === 'terminado'
              ? `${partido.local.nombre_corto} ${marcador(partido)} ${partido.visitante.nombre_corto}`
              : `${partido.local.nombre_corto} - ${partido.visitante.nombre_corto} · ${marcador(partido)}`}
          </ThemedText>
        )}
      </ConFoto>
      <EstadoJugada jugada={jugada} numero={numero} gana={gana} />
    </View>
  );
}

/** Solo lo que no dice ya el título de la tarjeta. */
function EstadoJugada({
  jugada: { participante },
  numero,
  gana,
}: Pick<FilaJugadaProps, 'jugada' | 'numero' | 'gana'>) {
  if (gana) {
    return <Etiqueta tono="oro">Ha ganado</Etiqueta>;
  }
  if (participante.perdonadas.includes(numero)) {
    return <Etiqueta tono="bien">Volvió con una vida</Etiqueta>;
  }
  if (participante.eliminado_en !== numero) {
    return null;
  }
  return plazoVuelta(participante) ? (
    <Etiqueta tono="oro">Puede volver</Etiqueta>
  ) : (
    <Etiqueta tono="mal">Fuera</Etiqueta>
  );
}

const styles = StyleSheet.create({
  sobre: { fontWeight: 600 },
  texto: { maxWidth: 420 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  equipo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  nombre: { flexShrink: 1 },
});
