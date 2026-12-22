import type { Metadata } from 'expo-router/server';
import { StyleSheet, View } from 'react-native';

import { Cargando } from '@/components/estado';
import { Medalla } from '@/components/medalla';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useTheme } from '@/hooks/use-theme';
import { dia } from '@/lib/fechas';
import { pedirLogros } from '@/lib/logros';

export function generateMetadata(): Metadata {
  return { title: 'Logros | Última Ronda' };
}

export default function LogrosScreen() {
  const theme = useTheme();
  const { datos: logros, error } = useConsulta(pedirLogros, 'logros');

  return (
    <Pantalla>
      <MensajeError>{error}</MensajeError>
      {!logros && !error && <Cargando />}
      {logros?.map(({ codigo, nombre, descripcion, objetivo, valor, conseguido }) => (
        <Tarjeta key={codigo}>
          <View style={styles.logro}>
            <Medalla codigo={codigo} conseguida={conseguido !== null} />
            <View style={styles.textos}>
              <ThemedText type="heading" role="heading" aria-level={2}>
                {nombre}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {descripcion}
              </ThemedText>
              {conseguido ? (
                <ThemedText type="smallBold" themeColor="gold">
                  Conseguido: {dia(conseguido).toLowerCase()}
                </ThemedText>
              ) : (
                objetivo > 1 && (
                  <View style={styles.progreso}>
                    <View style={[styles.barra, { backgroundColor: theme.backgroundSelected }]}>
                      <View
                        style={[
                          styles.hecho,
                          { backgroundColor: theme.accent, width: `${(100 * valor) / objetivo}%` },
                        ]}
                      />
                    </View>
                    <ThemedText type="small" themeColor="textSecondary">
                      {valor} de {objetivo}
                    </ThemedText>
                  </View>
                )
              )}
            </View>
          </View>
        </Tarjeta>
      ))}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  logro: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  textos: { flex: 1, gap: Spacing.half },
  progreso: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  barra: { flex: 1, height: 8, borderRadius: 99, overflow: 'hidden' },
  hecho: { height: '100%', borderRadius: 99 },
});
