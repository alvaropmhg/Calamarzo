import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Cabezal } from '@/components/cabezal';
import { Camiseta } from '@/components/camiseta';
import { Cargando, Vacio } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Opciones } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { SelectorJornada } from '@/components/selector-jornada';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useTheme } from '@/hooks/use-theme';
import { dia } from '@/lib/fechas';
import { nombreJornada, tituloJornada } from '@/lib/jornadas';
import { marcador, pedirMisEquipos, pedirPartidos, type Partido } from '@/lib/partidos';
import { enLista } from '@/lib/textos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Calendario | Última Ronda' };
}

/** Las temporadas de todas las ligas, primero la más reciente. */
const pedirTemporadas = () =>
  supabase
    .from('temporadas')
    .select('id, liga, ligas(nombre), jornadas(id, numero, limite)')
    .order('fecha_inicio', { ascending: false })
    .order('numero', { referencedTable: 'jornadas' });

const TRES_DIAS = 3 * 24 * 60 * 60 * 1000;

/** La jornada que se está jugando o, si no hay ninguna, la siguiente. */
function posicionActual(jornadas: { limite: string | null }[]) {
  const desde = Date.now() - TRES_DIAS;
  const i = jornadas.findIndex((j) => j.limite !== null && Date.parse(j.limite) > desde);
  return i === -1 ? jornadas.length - 1 : i;
}

const cabezal = <Cabezal titulo="Calendario" sinBarra />;

export default function CalendarioScreen() {
  const { datos, error } = useConsulta(pedirTemporadas, 'temporadas');
  const [liga, setLiga] = useState('PD');
  const [elegida, setElegida] = useState<number | null>(null);
  const temporada = datos?.find((t) => t.liga === liga);

  if (!datos || !temporada) {
    return (
      <Pantalla cabezal={cabezal}>
        <MensajeError>{error}</MensajeError>
        {!error && <Cargando />}
      </Pantalla>
    );
  }
  const { jornadas } = temporada;
  const ligas = [...new Map(datos.map((t) => [t.liga, t.ligas.nombre]))]
    .map(([valor, titulo]) => ({ valor, titulo }))
    .sort((a, b) => a.titulo.localeCompare(b.titulo));
  const posicion = elegida ?? posicionActual(jornadas);
  const jornada = jornadas[posicion];

  return (
    <Pantalla cabezal={cabezal}>
      {ligas.length > 1 && (
        <Opciones
          etiqueta="Liga"
          opciones={ligas}
          valor={liga}
          onCambio={(nueva) => {
            setLiga(nueva);
            setElegida(null);
          }}
        />
      )}
      <SelectorJornada
        titulo={tituloJornada(liga, jornada.numero)}
        onAnterior={posicion > 0 ? () => setElegida(posicion - 1) : undefined}
        onSiguiente={posicion < jornadas.length - 1 ? () => setElegida(posicion + 1) : undefined}
      />
      <Partidos
        key={jornada.id}
        jornadaId={jornada.id}
        nombre={nombreJornada(liga, jornada.numero)}
      />
      {/* Lo exigen las condiciones de football-data.org. */}
      <ThemedText type="small" themeColor="textSecondary">
        Football data provided by the Football-Data.org API
      </ThemedText>
    </Pantalla>
  );
}

/** Junta los partidos seguidos del mismo día. */
function porDias(partidos: Partido[]) {
  const dias: { titulo: string; partidos: Partido[] }[] = [];
  for (const partido of partidos) {
    const sinHora = partido.estado === 'pendiente' && !partido.hora_confirmada;
    const titulo = sinHora ? 'Horario por confirmar' : dia(partido.fecha);
    const grupo = dias.find((d) => d.titulo === titulo);
    if (grupo) {
      grupo.partidos.push(partido);
    } else {
      dias.push({ titulo, partidos: [partido] });
    }
  }
  return dias;
}

function Partidos({ jornadaId, nombre }: { jornadaId: number; nombre: string }) {
  const theme = useTheme();
  const pedir = useCallback(() => pedirPartidos(jornadaId), [jornadaId]);
  const { datos: partidos, error } = useConsulta(pedir, `partidos:${jornadaId}`);
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const pedirMios = useCallback(
    () => pedirMisEquipos(jornadaId, usuarioId),
    [jornadaId, usuarioId]
  );
  // Si falla, el calendario se ve igual, sin marcar nada.
  const { datos: mios } = useConsulta(pedirMios, `mis-equipos:${jornadaId}`);

  /** En qué grupos voy con un equipo. No cuenta lo que elegí para después de caer. */
  const gruposCon = (equipoId: number) => [
    ...new Set(
      mios
        ?.filter(
          ({ equipo_id, jornadas, participantes: { eliminado_en } }) =>
            equipo_id === equipoId && (eliminado_en === null || eliminado_en >= jornadas.numero)
        )
        .map(({ participantes }) => participantes.grupo_ediciones.grupos.nombre)
    ),
  ];

  return (
    <>
      <MensajeError>{error}</MensajeError>
      {!partidos && !error && <Cargando />}
      {partidos?.length === 0 && (
        <Vacio
          titulo="Faltan los cruces"
          texto={`Los partidos saldrán cuando se sepa quién juega la ${nombre}.`}
        />
      )}
      {porDias(partidos ?? []).map(({ titulo, partidos: delDia }) => (
        <Tarjeta key={titulo} titulo={titulo}>
          {delDia.map((partido) => {
            const elegidos = [partido.local, partido.visitante]
              .map((equipo) => ({ ...equipo, grupos: gruposCon(equipo.id) }))
              .filter(({ grupos }) => grupos.length > 0);
            return (
              <View
                key={partido.id}
                style={
                  elegidos.length > 0 && [styles.elegido, { backgroundColor: theme.primarySoft }]
                }>
                <View style={styles.partido}>
                  <ThemedText style={styles.local}>{partido.local.nombre_corto}</ThemedText>
                  <Camiseta equipoId={partido.local.id} />
                  <ThemedText
                    type={partido.estado === 'terminado' ? 'heading' : 'smallBold'}
                    themeColor={partido.estado === 'terminado' ? 'text' : 'textSecondary'}
                    style={styles.marcador}>
                    {marcador(partido)}
                  </ThemedText>
                  <Camiseta equipoId={partido.visitante.id} />
                  <ThemedText style={styles.visitante}>{partido.visitante.nombre_corto}</ThemedText>
                </View>
                {elegidos.map(({ id, nombre_corto, grupos }) => (
                  <ThemedText key={id} type="small" themeColor="accent" style={styles.miEquipo}>
                    {partido.estado === 'terminado' ? 'Ibas' : 'Vas'} con{' '}
                    <ThemedText type="smallBold" themeColor="accent">
                      {nombre_corto}
                    </ThemedText>{' '}
                    en {enLista(grupos)}
                  </ThemedText>
                ))}
              </View>
            );
          })}
        </Tarjeta>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  // Hasta el borde de la tarjeta, para que los partidos sigan alineados.
  elegido: { marginHorizontal: -Spacing.two, padding: Spacing.two, borderRadius: Radio.medio },
  miEquipo: { textAlign: 'center' },
  partido: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + Spacing.half },
  local: { flex: 1, textAlign: 'right' },
  marcador: { width: 68, textAlign: 'center' },
  visitante: { flex: 1 },
});
