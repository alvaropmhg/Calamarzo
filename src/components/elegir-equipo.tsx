import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { MensajeError } from '@/components/mensaje-error';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { mensajeDeError } from '@/lib/errores';
import type { Jornada, Participante } from '@/lib/juego';
import { supabase } from '@/lib/supabase';

const fechaYHora = (fecha: string) =>
  new Date(fecha).toLocaleString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

type ElegirEquipoProps = {
  edicionId: string;
  jornada: Jornada;
  yo: Participante;
  onElegido: () => void;
};

export function ElegirEquipo({ edicionId, jornada, yo, onElegido }: ElegirEquipoProps) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const elegido = yo.selecciones.find((s) => s.jornada_id === jornada.id);
  const usados = new Set(
    yo.selecciones.filter((s) => s.jornada_id !== jornada.id).map((s) => s.equipo_id)
  );

  async function elegir(equipoId: number) {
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
      onElegido();
    }
  }

  return (
    <Tarjeta titulo={`Jornada ${jornada.numero}: elige tu equipo`}>
      {jornada.limite && (
        <ThemedText>
          Tienes hasta el {fechaYHora(jornada.limite)}. Puedes cambiar hasta entonces.
        </ThemedText>
      )}
      {jornada.partidos.some((partido) => !partido.hora_confirmada) && (
        <ThemedText themeColor="textSecondary">
          LaLiga aún no ha confirmado todos los horarios, así que la hora límite puede adelantarse.
        </ThemedText>
      )}
      <ThemedText>
        {elegido
          ? `Has elegido: ${elegido.equipos.nombre_corto}`
          : 'Todavía no has elegido. Si no lo haces a tiempo, quedarás fuera.'}
      </ThemedText>
      <MensajeError>{error}</MensajeError>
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
              const esElegido = equipo.id === elegido?.equipo_id;
              const usado = usados.has(equipo.id);
              return (
                <View key={equipo.id} style={styles.equipo}>
                  <Boton
                    titulo={`${esElegido ? '✓ ' : ''}${equipo.nombre_corto}${usado ? ' (usado)' : ''}`}
                    aria-pressed={esElegido}
                    secundario={!esElegido}
                    disabled={
                      enviando ||
                      usado ||
                      partido.estado !== 'pendiente' ||
                      new Date(partido.fecha) <= new Date()
                    }
                    onPress={() => elegir(equipo.id)}
                  />
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  partido: { gap: Spacing.one },
  equipos: { flexDirection: 'row', gap: Spacing.two },
  equipo: { flex: 1 },
});
