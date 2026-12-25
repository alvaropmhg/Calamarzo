import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { AyudaEquipo, textoAyuda } from '@/components/ayuda-equipo';
import { Boton } from '@/components/boton';
import { Camiseta } from '@/components/camiseta';
import { MensajeError } from '@/components/mensaje-error';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { fechaYHora } from '@/lib/fechas';
import { pedirAyuda, type Jornada, type Participante } from '@/lib/juego';
import { supabase } from '@/lib/supabase';

type ElegirEquipoProps = {
  edicionId: string;
  temporadaId: number;
  jornada: Jornada;
  yo: Participante;
  /** Le quedan vidas para volver si falla. */
  conVidas: boolean;
  onElegido: () => void;
};

export function ElegirEquipo({
  edicionId,
  temporadaId,
  jornada,
  yo,
  conVidas,
  onElegido,
}: ElegirEquipoProps) {
  const avisar = useAviso();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pedir = useCallback(() => pedirAyuda(temporadaId), [temporadaId]);
  const { datos: ayudas, error: errorAyuda } = useConsulta(pedir, `ayuda:${temporadaId}`);

  const elegido = yo.selecciones.find((s) => s.jornada_id === jornada.id);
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
    <Tarjeta titulo={`Jornada ${jornada.numero}: elige tu equipo`}>
      {jornada.limite && (
        <ThemedText>
          Tienes hasta el {fechaYHora(jornada.limite)}. Puedes cambiar hasta entonces.
        </ThemedText>
      )}
      {jornada.partidos.some((partido) => !partido.hora_confirmada) && (
        <ThemedText themeColor="textSecondary">
          La liga aún no ha confirmado todos los horarios, así que la hora límite puede adelantarse.
        </ThemedText>
      )}
      {elegido ? (
        <View style={styles.elegido}>
          <Camiseta equipoId={elegido.equipo_id} lado={40} />
          <ThemedText type="heading" style={styles.nombreElegido}>
            Has elegido: {elegido.equipos.nombre_corto}
          </ThemedText>
        </View>
      ) : (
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
          Debajo de cada equipo ves su posición en la liga y sus últimos cinco partidos: G ganado, E
          empatado y P perdido. El más reciente está a la derecha.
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
              const esElegido = equipo.id === elegido?.equipo_id;
              const usado = usados.has(equipo.id);
              const titulo = `${esElegido ? '✓ ' : ''}${equipo.nombre_corto}${usado ? ' (usado)' : ''}`;
              const ayuda = ayudas?.find((a) => a.equipo_id === equipo.id);
              return (
                <View key={equipo.id} style={styles.equipo}>
                  <Boton
                    titulo={titulo}
                    detalle={ayuda && <AyudaEquipo ayuda={ayuda} elegido={esElegido} />}
                    aria-label={ayuda && `${titulo}, ${textoAyuda(ayuda)}`}
                    imagen={<Camiseta equipoId={equipo.id} lado={56} />}
                    aria-pressed={esElegido}
                    tipo={esElegido ? 'principal' : 'secundario'}
                    disabled={
                      enviando ||
                      usado ||
                      partido.estado !== 'pendiente' ||
                      new Date(partido.fecha) <= new Date()
                    }
                    onPress={() => elegir(equipo.id, equipo.nombre_corto)}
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
  elegido: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  nombreElegido: { flex: 1 },
  falta: { fontWeight: 600 },
  partido: { gap: Spacing.one },
  equipos: { flexDirection: 'row', gap: Spacing.two },
  equipo: { flex: 1 },
});
