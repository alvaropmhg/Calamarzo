import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Cabezal } from '@/components/cabezal';
import { Camiseta } from '@/components/camiseta';
import { CompartirResumen } from '@/components/compartir-resumen';
import { ConFoto } from '@/components/con-foto';
import { EquiposElegidos } from '@/components/equipos-elegidos';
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
import { urlWeb } from '@/lib/compartir';
import { rutaFoto } from '@/lib/fotos';
import type { DatosImagen } from '@/lib/imagen-resumen';
import { tituloJornada } from '@/lib/jornadas';
import type { Edicion } from '@/lib/juego';
import { marcador, pedirPartidos, type Partido } from '@/lib/partidos';
import {
  etiquetaDe,
  miResultado,
  pedirResumen,
  repartir,
  textoResumen,
  textoVidaPerdida,
  ultimaJornada,
  vidaPerdida,
  type EtiquetaJugada,
  type Jugada,
  type VidaPerdida,
} from '@/lib/resumen';
import { useSesion } from '@/lib/sesion';

export function generateMetadata(): Metadata {
  return { title: 'Resumen de la jornada | Última Ronda' };
}

export default function ResumenScreen() {
  const { id = '', jornada: pedida } = useLocalSearchParams<{ id?: string; jornada?: string }>();
  const pedir = useCallback(() => pedirResumen(id), [id]);
  const { datos, error } = useConsulta(pedir, `resumen:${id}`);

  const numeros = datos?.jornadas ?? [];
  const encontrada = numeros.findIndex((j) => j.numero === Number(pedida));
  const posicion = encontrada === -1 ? numeros.length - 1 : encontrada;
  const jornadaId = numeros[posicion]?.id;
  const pedirSuyos = useCallback(
    // Mientras no se sabe la jornada, no hay partidos que pedir.
    async () => (jornadaId ? pedirPartidos(jornadaId) : { data: null, error: null }),
    [jornadaId]
  );
  const { datos: partidos, error: errorPartidos } = useConsulta(
    pedirSuyos,
    `partidos:${jornadaId ?? ''}`
  );

  if (!datos) {
    return <Pantalla>{error ? <MensajeError>{error}</MensajeError> : <Cargando />}</Pantalla>;
  }
  const { edicion, jornadas } = datos;
  if (!edicion || jornadas.length === 0) {
    return (
      <Pantalla>
        <MensajeError>{error}</MensajeError>
        <Vacio
          titulo="Aún no hay resumen"
          texto="Aparecerá cuando cierre el plazo de la primera jornada del juego."
        />
      </Pantalla>
    );
  }

  const jornada = jornadas[posicion];
  // La jornada va en la dirección, para no perderla al recargar la página.
  const irA = (nueva: number) =>
    jornadas[nueva] && (() => router.setParams({ jornada: String(jornadas[nueva].numero) }));

  return (
    <Pantalla cabezal={<CabezalResumen edicion={edicion} jornada={jornada} partidos={partidos} />}>
      <MensajeError>{errorPartidos}</MensajeError>
      <MensajeError>{error}</MensajeError>
      <SelectorJornada
        titulo={tituloJornada(edicion.temporadas.liga, jornada.numero)}
        onAnterior={irA(posicion - 1)}
        onSiguiente={irA(posicion + 1)}
      />
      <Resumen key={jornada.id} edicion={edicion} jornada={jornada} partidos={partidos} />
      {/* Lo exigen las condiciones de football-data.org. */}
      <ThemedText type="small" themeColor="textSecondary">
        Football data provided by the Football-Data.org API
      </ThemedText>
    </Pantalla>
  );
}

/** Quién sigue, quién cae y quién gana en una jornada, con el titular que lo cuenta. */
function resumir(edicion: Edicion, numero: number) {
  const reparto = repartir(edicion, numero);
  const esFinal = edicion.estado === 'terminada' && numero === ultimaJornada(edicion);
  const ganadores = edicion.participantes.filter((p) => esFinal && p.estado === 'ganador');
  const nicks = ganadores.map((p) => p.usuarios.nick);
  return { reparto, ganadores, ...textoResumen(reparto, nicks) };
}

type ResumenProps = {
  edicion: Edicion;
  jornada: { id: number; numero: number };
  partidos: Partido[] | null;
};

const buscarPartido = (partidos: Partido[] | null, { seleccion }: Jugada) =>
  partidos?.find(
    ({ local, visitante }) =>
      seleccion?.equipo_id === local.id || seleccion?.equipo_id === visitante.id
  );

/** Por ejemplo: "Betis 1 - 0 Celta" o "Betis - Celta · 21:00". */
const textoPartido = (partido: Partido) =>
  partido.estado === 'terminado'
    ? `${partido.local.nombre_corto} ${marcador(partido)} ${partido.visitante.nombre_corto}`
    : `${partido.local.nombre_corto} - ${partido.visitante.nombre_corto} · ${marcador(partido)}`;

/** Primero lo que me pasó a mí y debajo lo del grupo. Si ya no jugaba, solo lo del grupo. */
function CabezalResumen({ edicion, jornada, partidos }: ResumenProps) {
  const { sesion } = useSesion();
  const { titulo, texto } = resumir(edicion, jornada.numero);
  const mio = miResultado(edicion, jornada.numero, sesion?.user.id);
  const { liga, ligas } = edicion.temporadas;
  const sobre = `${ligas.nombre} · ${tituloJornada(liga, jornada.numero)}`;
  if (!mio) {
    return (
      <Cabezal sobre={sobre} titulo={titulo} tituloLargo={titulo.length > 20}>
        <ThemedText themeColor="textSecondary">{texto}</ThemedText>
      </Cabezal>
    );
  }
  const { seleccion } = mio.jugada;
  const partido = buscarPartido(partidos, mio.jugada);
  return (
    <Cabezal
      sobre={sobre}
      titulo={mio.titulo}
      tituloLargo={mio.titulo.length > 20}
      fondo={mio.cae ? 'oscura' : 'campo'}
      dibujo={mio.cae ? 'caido' : seleccion ? null : 'calamar'}
      camiseta={mio.cae ? undefined : seleccion?.equipo_id}>
      <ThemedText type="smallBold">
        {seleccion
          ? `${seleccion.resultado === 'pendiente' ? 'Vas' : 'Ibas'} con ${seleccion.equipos.nombre_corto}`
          : 'No elegiste equipo a tiempo'}
      </ThemedText>
      {partido && <ThemedText type="small">{textoPartido(partido)}</ThemedText>}
      <ThemedText type="small" themeColor="textSecondary">
        {titulo}. {texto}
      </ThemedText>
    </Cabezal>
  );
}

function Resumen({ edicion, jornada, partidos }: ResumenProps) {
  const { fotos } = useFotos(edicion.participantes.map((p) => rutaFoto('usuarios', p.usuario_id)));

  const { reparto, ganadores, titulo } = resumir(edicion, jornada.numero);
  const secciones = [
    { titulo: 'Siguen', jugadas: reparto.siguen },
    { titulo: 'Por decidir', jugadas: reparto.pendientes },
    { titulo: 'Pierden una vida', jugadas: reparto.pierdenVida },
    { titulo: 'Caen', jugadas: reparto.caen },
  ];

  const partidoDe = (jugada: Jugada) => buscarPartido(partidos, jugada);
  const gana = ({ participante }: Jugada) => ganadores.includes(participante);
  const enImagen = (jugadas: Jugada[]) =>
    jugadas.map((jugada) => ({
      jugada,
      partido: partidoDe(jugada),
      // Lo que no diga ya el título de su sección.
      etiqueta: gana(jugada) ? null : etiquetaDe(edicion, jugada, jornada.numero, false),
      vida: gana(jugada) ? null : vidaPerdida(edicion, jugada.participante, jornada.numero),
    }));
  const todas = secciones.flatMap(({ jugadas }) => jugadas);
  const sinGanar = (jugadas: Jugada[]) => jugadas.filter((jugada) => !gana(jugada));
  const imagen: DatosImagen = {
    grupo: edicion.grupos.nombre,
    liga: edicion.temporadas.ligas.nombre,
    jornada: tituloJornada(edicion.temporadas.liga, jornada.numero),
    titulo,
    web: urlWeb()?.replace(/^https?:\/\//, '') ?? '',
    secciones: [
      {
        titulo: ganadores.length === 1 ? 'Gana' : 'Ganan',
        tono: 'oro',
        jugadas: enImagen(todas.filter(gana)),
      },
      { titulo: 'Caen', tono: 'mal', jugadas: enImagen(sinGanar(reparto.caen)) },
      {
        titulo: reparto.pierdenVida.length === 1 ? 'Pierde una vida' : 'Pierden una vida',
        tono: 'oro',
        jugadas: enImagen(sinGanar(reparto.pierdenVida)),
      },
      { titulo: 'Por decidir', tono: 'oro', jugadas: enImagen(reparto.pendientes) },
      { titulo: 'Siguen', tono: 'bien', jugadas: enImagen(sinGanar(reparto.siguen)) },
    ],
  };

  return (
    <>
      {partidos && <CompartirResumen datos={imagen} />}
      <EquiposElegidos
        jugadas={todas}
        textoPartido={(jugada) => {
          const partido = partidoDe(jugada);
          return partido && textoPartido(partido);
        }}
      />
      {secciones.map(
        ({ titulo: seccion, jugadas }) =>
          jugadas.length > 0 && (
            <Tarjeta key={seccion} titulo={`${seccion} (${jugadas.length})`}>
              {jugadas.map((jugada) => (
                <FilaJugada
                  key={jugada.participante.id}
                  jugada={jugada}
                  etiqueta={etiquetaDe(edicion, jugada, jornada.numero, gana(jugada))}
                  vida={
                    gana(jugada) ? null : vidaPerdida(edicion, jugada.participante, jornada.numero)
                  }
                  partido={partidoDe(jugada)}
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
  etiqueta: EtiquetaJugada | null;
  vida: VidaPerdida | null;
  partido?: Partido;
  foto?: string;
};

function FilaJugada({ jugada, etiqueta, vida, partido, foto }: FilaJugadaProps) {
  const { sesion } = useSesion();
  const { participante, seleccion } = jugada;
  const { nick } = participante.usuarios;
  return (
    <View style={styles.fila}>
      <ConFoto uri={foto} nombre={nick}>
        <ThemedText style={styles.nick}>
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
            {textoPartido(partido)}
          </ThemedText>
        )}
        {vida && (
          <ThemedText type="small" themeColor="gold">
            {textoVidaPerdida(vida)}
          </ThemedText>
        )}
      </ConFoto>
      {etiqueta && <Etiqueta tono={etiqueta.tono}>{etiqueta.texto}</Etiqueta>}
    </View>
  );
}

const styles = StyleSheet.create({
  nick: { fontWeight: 700 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  equipo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  nombre: { flexShrink: 1 },
});
