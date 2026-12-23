import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { ConFoto } from '@/components/con-foto';
import { Cargando, Vacio } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useTheme } from '@/hooks/use-theme';
import { porcentajeAcierto } from '@/lib/estadisticas';
import { rutaFoto } from '@/lib/fotos';
import type { Grupo } from '@/lib/grupos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

type SeccionClasificacionProps = { grupo: Grupo; fotos: Record<string, string> };

export function SeccionClasificacion({ grupo, fotos }: SeccionClasificacionProps) {
  const theme = useTheme();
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
          icono="trofeo"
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
              <View key={fila.usuario_id} style={styles.fila}>
                <View
                  style={[
                    styles.puesto,
                    { backgroundColor: lider ? theme.goldSoft : theme.backgroundSelected },
                  ]}>
                  <ThemedText type="smallBold" themeColor={lider ? 'gold' : 'textSecondary'}>
                    {i + 1}
                  </ThemedText>
                </View>
                <ConFoto uri={fotos[rutaFoto('usuarios', fila.usuario_id)]} nombre={fila.nick}>
                  <ThemedText>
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
                  <ThemedText type="heading">{fila.ganados}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {fila.ganados === 1 ? 'ganado' : 'ganados'}
                  </ThemedText>
                </View>
              </View>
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

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  puesto: {
    width: 28,
    height: 28,
    borderRadius: Radio.pequeno,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detalles: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three },
  ganados: { alignItems: 'flex-end' },
});
