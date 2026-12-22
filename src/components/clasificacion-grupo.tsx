import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { ConFoto } from '@/components/con-foto';
import { MensajeError } from '@/components/mensaje-error';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { porcentajeAcierto } from '@/lib/estadisticas';
import { rutaFoto } from '@/lib/fotos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

type ClasificacionGrupoProps = { grupoId: string; fotos: Record<string, string> };

export function ClasificacionGrupo({ grupoId, fotos }: ClasificacionGrupoProps) {
  const { sesion } = useSesion();
  const pedir = useCallback(
    () => supabase.rpc('clasificacion_grupo', { p_grupo_id: grupoId }),
    [grupoId]
  );
  const { datos: filas, error } = useConsulta(pedir);

  return (
    <Tarjeta titulo="Clasificación del grupo">
      <MensajeError>{error}</MensajeError>
      {filas?.map((fila, i) => (
        <View key={fila.usuario_id} style={styles.fila}>
          <ThemedText type="smallBold" style={styles.puesto}>
            {i + 1}
          </ThemedText>
          <View style={styles.jugador}>
            <ConFoto uri={fotos[rutaFoto('usuarios', fila.usuario_id)]} nombre={fila.nick}>
              <ThemedText>
                {fila.nick}
                {fila.usuario_id === sesion?.user.id && ' (tú)'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Ganados: {fila.ganados} de {fila.jugados} · Acierto:{' '}
                {porcentajeAcierto(fila.aciertos, fila.fallos)}
              </ThemedText>
            </ConFoto>
          </View>
        </View>
      ))}
      <ThemedText type="small" themeColor="textSecondary">
        Primero va quien ha ganado más juegos y después quien tiene más aciertos.
      </ThemedText>
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  puesto: { width: Spacing.four, textAlign: 'center' },
  jugador: { flex: 1 },
});
