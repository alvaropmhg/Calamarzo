import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { Camiseta } from '@/components/camiseta';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { fechaYHora } from '@/lib/fechas';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Calendario de LaLiga | Última Ronda' };
}

const pedirJornadas = () =>
  supabase
    .from('temporadas')
    .select('jornadas(id, numero, limite)')
    .order('fecha_inicio', { ascending: false })
    .order('numero', { referencedTable: 'jornadas' })
    .limit(1)
    .maybeSingle();

const TRES_DIAS = 3 * 24 * 60 * 60 * 1000;

/** La jornada que se está jugando o, si no hay ninguna, la siguiente. */
function posicionActual(jornadas: { limite: string | null }[]) {
  const desde = Date.now() - TRES_DIAS;
  const i = jornadas.findIndex((j) => j.limite !== null && Date.parse(j.limite) > desde);
  return i === -1 ? jornadas.length - 1 : i;
}

export default function CalendarioScreen() {
  const { datos, error } = useConsulta(pedirJornadas);
  const [elegida, setElegida] = useState<number | null>(null);

  if (!datos || datos.jornadas.length === 0) {
    return (
      <Pantalla>
        <MensajeError>{error}</MensajeError>
        {!error && <ThemedText themeColor="textSecondary">Cargando…</ThemedText>}
      </Pantalla>
    );
  }
  const { jornadas } = datos;
  const posicion = elegida ?? posicionActual(jornadas);
  const jornada = jornadas[posicion];

  return (
    <Pantalla>
      <View style={styles.selector}>
        <Boton
          titulo="‹"
          aria-label="Jornada anterior"
          secundario
          disabled={posicion === 0}
          onPress={() => setElegida(posicion - 1)}
        />
        <ThemedText role="heading" aria-level={1} style={styles.titulo}>
          Jornada {jornada.numero}
        </ThemedText>
        <Boton
          titulo="›"
          aria-label="Jornada siguiente"
          secundario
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

type EstadoPartido = { estado: string; fecha: string; hora_confirmada: boolean };

function textoPartido({ estado, fecha, hora_confirmada }: EstadoPartido) {
  switch (estado) {
    case 'terminado':
      return `Terminado · ${fechaYHora(fecha)}`;
    case 'en_juego':
      return 'En juego';
    case 'aplazado':
      return 'Aplazado';
    case 'cancelado':
      return 'Cancelado';
    default:
      return hora_confirmada ? fechaYHora(fecha) : 'Horario por confirmar';
  }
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
  const { datos: partidos, error } = useConsulta(pedir);

  return (
    <>
      <MensajeError>{error}</MensajeError>
      {!partidos && !error && <ThemedText themeColor="textSecondary">Cargando…</ThemedText>}
      {partidos?.map((partido) => (
        <ThemedView key={partido.id} type="backgroundElement" style={styles.partido}>
          <ThemedText type="small" themeColor="textSecondary">
            {textoPartido(partido)}
          </ThemedText>
          <View style={styles.marcador}>
            <ThemedText style={styles.local}>{partido.local.nombre_corto}</ThemedText>
            <Camiseta equipoId={partido.local.id} />
            <ThemedText style={styles.goles}>
              {partido.estado === 'terminado'
                ? `${partido.goles_local} - ${partido.goles_visitante}`
                : '-'}
            </ThemedText>
            <Camiseta equipoId={partido.visitante.id} />
            <ThemedText style={styles.visitante}>{partido.visitante.nombre_corto}</ThemedText>
          </View>
        </ThemedView>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  selector: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  titulo: { flex: 1, textAlign: 'center', fontSize: 20, fontWeight: 700 },
  partido: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.one,
    alignItems: 'center',
  },
  marcador: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: Spacing.two },
  local: { flex: 1, textAlign: 'right' },
  goles: { width: 48, textAlign: 'center', fontWeight: 700 },
  visitante: { flex: 1 },
});
