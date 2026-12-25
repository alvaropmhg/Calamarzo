import { useCallback, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { ConFoto } from '@/components/con-foto';
import { Cargando, Vacio } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Superficie } from '@/components/superficie';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { porcentajeAcierto } from '@/lib/estadisticas';
import { rutaFoto } from '@/lib/fotos';
import type { Grupo } from '@/lib/grupos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

type SeccionClasificacionProps = { grupo: Grupo; fotos: Record<string, string> };

export function SeccionClasificacion({ grupo, fotos }: SeccionClasificacionProps) {
  const { sesion } = useSesion();
  const pedir = useCallback(
    () => supabase.rpc('clasificacion_grupo', { p_grupo_id: grupo.id }),
    [grupo.id]
  );
  const { datos: filas, error } = useConsulta(pedir, `clasificacion:${grupo.id}`);

  if (grupo.grupo_ediciones.length === 0) {
    return (
      <Pantalla>
        <Vacio
          titulo="Aún no hay clasificación"
          texto="Aparecerá cuando el grupo empiece su primer juego."
        />
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <MensajeError>{error}</MensajeError>
      {!filas && !error && <Cargando />}
      {filas && (
        <Tarjeta titulo="Clasificación del grupo">
          {filas.map((fila, i) => {
            // El primer puesto solo se destaca si ya ha ganado algo.
            const lider = i === 0 && fila.ganados > 0;
            return (
              <Fila key={fila.usuario_id} lider={lider}>
                <ThemedText
                  type="subtitle"
                  themeColor={lider ? 'text' : 'textSecondary'}
                  style={styles.puesto}>
                  {i + 1}
                </ThemedText>
                <ConFoto uri={fotos[rutaFoto('usuarios', fila.usuario_id)]} nombre={fila.nick}>
                  <ThemedText style={styles.nick}>
                    {fila.nick}
                    {fila.usuario_id === sesion?.user.id && ' (tú)'}
                  </ThemedText>
                  <View style={styles.detalles}>
                    <ThemedText type="small" themeColor="textSecondary">
                      Jugados: {fila.jugados}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      Acierto: {porcentajeAcierto(fila.aciertos, fila.fallos)}
                    </ThemedText>
                    {fila.vidas !== null && fila.vidas > 0 && (
                      <ThemedText type="small" themeColor="textSecondary">
                        Vidas gastadas: {fila.vidas_gastadas}
                      </ThemedText>
                    )}
                  </View>
                </ConFoto>
                <View style={styles.ganados}>
                  <ThemedText type="subtitle">{fila.ganados}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {fila.ganados === 1 ? 'ganado' : 'ganados'}
                  </ThemedText>
                </View>
              </Fila>
            );
          })}
          <ThemedText type="small" themeColor="textSecondary">
            Primero va quien ha ganado más juegos y después quien tiene más aciertos.
          </ThemedText>
        </Tarjeta>
      )}
    </Pantalla>
  );
}

/** El primer puesto va sobre el césped. */
function Fila({ lider, children }: PropsWithChildren<{ lider: boolean }>) {
  return lider ? (
    <Superficie fondo="campo" style={[styles.fila, styles.lider]}>
      {children}
    </Superficie>
  ) : (
    <View style={styles.fila}>{children}</View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  // Hasta el borde de la tarjeta, para que los nombres sigan alineados.
  lider: {
    marginHorizontal: -Spacing.two,
    padding: Spacing.two,
    borderRadius: Radio.medio,
  },
  puesto: { minWidth: 26, textAlign: 'center', fontVariant: ['tabular-nums'] },
  nick: { fontWeight: 700 },
  detalles: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three },
  ganados: { alignItems: 'flex-end' },
});
