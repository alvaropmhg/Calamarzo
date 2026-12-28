import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { BotonEquipo } from '@/components/boton-equipo';
import { MensajeError } from '@/components/mensaje-error';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { fechaYHora } from '@/lib/fechas';
import { rondaDe, tituloJornada } from '@/lib/jornadas';
import { pedirAyuda, type Jornada, type Participante } from '@/lib/juego';
import { supabase } from '@/lib/supabase';

type ElegirEquipoProps = {
  edicionId: string;
  temporadaId: number;
  liga: string;
  jornada: Jornada;
  yo: Participante;
  /** Le quedan vidas para volver si falla. */
  conVidas: boolean;
  /** Con qué resultado se sigue. */
  reglas: string;
  onElegido: () => void;
};

export function ElegirEquipo({
  edicionId,
  temporadaId,
  liga,
  jornada,
  yo,
  conVidas,
  reglas,
  onElegido,
}: ElegirEquipoProps) {
  const avisar = useAviso();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pedir = useCallback(() => pedirAyuda(temporadaId), [temporadaId]);
  const { datos: ayudas, error: errorAyuda } = useConsulta(pedir, `ayuda:${temporadaId}`);

  const elegido = yo.selecciones.find((s) => s.jornada_id === jornada.id);
  const ronda = rondaDe(liga, jornada.numero);
  const usados = new Set(
    yo.selecciones.filter((s) => s.jornada_id !== jornada.id).map((s) => s.equipo_id)
  );

  async function elegir(equipoId: number, nombre: string) {
    setError(null);
    setEnviando(true);
    const { error: fallo } = await supabase.rpc('elegir_equipo', {
      p_edicion_id: edicionId,
      p_equipo_id: equipoId,
    });
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
    } else {
      avisar(`Has elegido: ${nombre}`);
      onElegido();
    }
  }

  return (
    <Tarjeta
      titulo={`${tituloJornada(liga, jornada.numero)}: ${elegido ? 'cambia si quieres' : 'elige tu equipo'}`}>
      <ThemedText>{reglas}</ThemedText>
      {ronda && (
        <ThemedText themeColor="textSecondary">
          Cuenta el resultado de este partido a los 90 minutos: sin prórroga, penaltis ni el global
          de la eliminatoria.
        </ThemedText>
      )}
      {ronda && jornada.partidos.length < ronda.partidos && (
        <ThemedText themeColor="textSecondary">Todavía faltan cruces por decidir.</ThemedText>
      )}
      {jornada.partidos.some((partido) => !partido.hora_confirmada) && (
        <ThemedText themeColor="textSecondary">
          Aún no están confirmados todos los horarios, así que la hora límite puede adelantarse.
        </ThemedText>
      )}
      {!elegido && (
        <ThemedText themeColor="error" style={styles.falta}>
          Todavía no has elegido. Si no lo haces a tiempo,{' '}
          {conVidas ? 'caerás y tendrás que gastar una vida para volver.' : 'quedarás fuera.'}
        </ThemedText>
      )}
      <MensajeError>{error}</MensajeError>
      {errorAyuda ? (
        <ThemedText type="small" themeColor="textSecondary">
          No hemos podido cargar la posición y los resultados de los equipos.
        </ThemedText>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          Posición y últimos cinco partidos: G ganado, E empatado, P perdido. El último, a la
          derecha.
        </ThemedText>
      )}
      {jornada.partidos.map((partido) => (
        <View key={partido.id} style={styles.partido}>
          <ThemedText type="small" themeColor="textSecondary">
            {partido.estado === 'pendiente'
              ? partido.hora_confirmada
                ? fechaYHora(partido.fecha)
                : 'Horario por confirmar'
              : 'No disponible en esta jornada'}
          </ThemedText>
          <View style={styles.equipos}>
            {[partido.local, partido.visitante].map((equipo) => {
              const usado = usados.has(equipo.id);
              return (
                <BotonEquipo
                  key={equipo.id}
                  equipo={equipo}
                  ayuda={ayudas?.find((a) => a.equipo_id === equipo.id)}
                  elegido={equipo.id === elegido?.equipo_id}
                  usado={usado}
                  disabled={
                    enviando ||
                    usado ||
                    partido.estado !== 'pendiente' ||
                    new Date(partido.fecha) <= new Date()
                  }
                  onPress={() => elegir(equipo.id, equipo.nombre_corto)}
                />
              );
            })}
          </View>
        </View>
      ))}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  falta: { fontWeight: 600 },
  partido: { gap: Spacing.one },
  equipos: { flexDirection: 'row', gap: Spacing.two },
});
