import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { Camiseta } from '@/components/camiseta';
import { Cargando } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Opciones } from '@/components/opciones';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { dia, hora } from '@/lib/fechas';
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

export default function CalendarioScreen() {
  const { datos, error } = useConsulta(pedirTemporadas, 'temporadas');
  const [liga, setLiga] = useState('PD');
  const [elegida, setElegida] = useState<number | null>(null);
  const temporada = datos?.find((t) => t.liga === liga);

  if (!datos || !temporada) {
    return (
      <Pantalla>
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
    <Pantalla>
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
      <View style={styles.selector}>
        <Boton
          titulo="Jornada anterior"
          icono="anterior"
          soloIcono
          tipo="secundario"
          disabled={posicion === 0}
          onPress={() => setElegida(posicion - 1)}
        />
        <ThemedText type="subtitle" role="heading" aria-level={1} style={styles.titulo}>
          Jornada {jornada.numero}
        </ThemedText>
        <Boton
          titulo="Jornada siguiente"
          icono="siguiente"
          soloIcono
          tipo="secundario"
          disabled={posicion === jornadas.length - 1}
          onPress={() => setElegida(posicion + 1)}
        />
      </View>
      <Partidos key={jornada.id} jornadaId={jornada.id} />
      {/* Lo exigen las condiciones de football-data.org. */}
      <ThemedText type="small" themeColor="textSecondary">
        Football data provided by the Football-Data.org API
      </ThemedText>
    </Pantalla>
  );
}

type Partido = {
  estado: string;
  fecha: string;
  hora_confirmada: boolean;
  goles_local: number | null;
  goles_visitante: number | null;
};

/** El resultado, la hora o lo que pasa con el partido. */
function marcador({ estado, fecha, hora_confirmada, goles_local, goles_visitante }: Partido) {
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

/** Junta los partidos seguidos del mismo día. */
function porDias<P extends Partido>(partidos: P[]) {
  const dias: { titulo: string; partidos: P[] }[] = [];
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

function Partidos({ jornadaId }: { jornadaId: number }) {
  const pedir = useCallback(
    () =>
      supabase
        .from('partidos')
        .select(
          `id, fecha, hora_confirmada, estado, goles_local, goles_visitante,
          local:equipos!partidos_local_id_fkey(id, nombre_corto),
          visitante:equipos!partidos_visitante_id_fkey(id, nombre_corto)`
        )
        .eq('jornada_id', jornadaId)
        .order('fecha')
        .order('id'),
    [jornadaId]
  );
  const { datos: partidos, error } = useConsulta(pedir, `partidos:${jornadaId}`);

  return (
    <>
      <MensajeError>{error}</MensajeError>
      {!partidos && !error && <Cargando />}
      {porDias(partidos ?? []).map(({ titulo, partidos: delDia }) => (
        <Tarjeta key={titulo} titulo={titulo}>
          {delDia.map((partido) => (
            <View key={partido.id} style={styles.partido}>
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
          ))}
        </Tarjeta>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  selector: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  titulo: { flex: 1, textAlign: 'center' },
  partido: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  local: { flex: 1, textAlign: 'right' },
  marcador: { width: 76, textAlign: 'center' },
  visitante: { flex: 1 },
});
