import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Ayuda } from '@/lib/juego';

const LETRAS: Record<string, { nombre: string; fondo: ThemeColor; texto: ThemeColor }> = {
  G: { nombre: 'ganado', fondo: 'primarySoft', texto: 'accent' },
  E: { nombre: 'empatado', fondo: 'backgroundSelected', texto: 'textSecondary' },
  P: { nombre: 'perdido', fondo: 'errorSoft', texto: 'error' },
};

/** Lo mismo que se ve, para los lectores de pantalla. */
export function textoAyuda({ posicion, puntos, ultimos }: Ayuda) {
  const partidos = [...ultimos].map((letra) => LETRAS[letra].nombre).join(', ');
  return `${posicion}.º con ${puntos} puntos${partidos && `. Últimos partidos: ${partidos}`}`;
}

/** Posición de un equipo en la liga y sus últimos resultados. */
export function AyudaEquipo({ ayuda, elegido }: { ayuda: Ayuda; elegido: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.ayuda}>
      <ThemedText type="small" themeColor={elegido ? 'onPrimary' : 'textSecondary'}>
        {ayuda.posicion}.º
      </ThemedText>
      <View style={styles.letras}>
        {[...ayuda.ultimos].map((letra, i) => {
          const { fondo, texto } = LETRAS[letra];
          return (
            <View key={i} style={[styles.letra, { backgroundColor: theme[fondo] }]}>
              <ThemedText style={styles.texto} themeColor={texto}>
                {letra}
              </ThemedText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ayuda: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Spacing.one },
  letras: { flexDirection: 'row', gap: 1 },
  letra: { width: 13, height: 16, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  texto: { fontSize: 10, lineHeight: 14, fontWeight: 700 },
});
