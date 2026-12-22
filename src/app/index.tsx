import type { Metadata } from 'expo-router/server';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function generateMetadata(): Metadata {
  return {
    title: 'Última Ronda',
    description: 'Elige un equipo cada jornada y aguanta hasta el final.',
  };
}

const REGLAS = [
  {
    titulo: 'Elige un equipo cada jornada',
    texto: 'No puedes repetir equipo dentro de la misma edición.',
  },
  {
    titulo: 'Si gana, sigues',
    texto: 'Cada grupo decide si el empate también te mantiene dentro.',
  },
  {
    titulo: 'Si pierde, quedas eliminado',
    texto: 'Cada grupo juega una edición por temporada.',
  },
];

export default function InicioScreen() {
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[
        styles.contenido,
        { paddingTop: insets.top + Spacing.six, paddingBottom: insets.bottom + Spacing.five },
      ]}>
      <View style={styles.columna}>
        <ThemedText type="title" role="heading" aria-level={1}>
          Última Ronda
        </ThemedText>
        <ThemedText themeColor="textSecondary">
          Elige un equipo cada jornada y aguanta hasta el final.
        </ThemedText>
        {REGLAS.map((regla) => (
          <ThemedView key={regla.titulo} type="backgroundElement" style={styles.tarjeta}>
            <ThemedText role="heading" aria-level={2} style={styles.tituloTarjeta}>
              {regla.titulo}
            </ThemedText>
            <ThemedText themeColor="textSecondary">{regla.texto}</ThemedText>
          </ThemedView>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { flexGrow: 1, alignItems: 'center', paddingHorizontal: Spacing.four },
  columna: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  tarjeta: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.one },
  tituloTarjeta: { fontSize: 18, fontWeight: 700 },
});
