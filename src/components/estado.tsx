import type { PropsWithChildren } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Cargando() {
  const theme = useTheme();
  return (
    <View style={styles.centro}>
      <ActivityIndicator size="large" color={theme.accent} aria-label="Cargando" />
    </View>
  );
}

type VacioProps = PropsWithChildren<{
  titulo: string;
  texto: string;
  /** Para las pantallas que ya llevan el calamar arriba. */
  sinDibujo?: boolean;
}>;

/** Para cuando todavía no hay nada que enseñar. Dentro puede llevar botones. */
export function Vacio({ titulo, texto, sinDibujo, children }: VacioProps) {
  const theme = useTheme();
  return (
    <View style={styles.centro}>
      {!sinDibujo && (
        <View aria-hidden style={[styles.circulo, { backgroundColor: theme.marca }]}>
          <Image
            source={require('@/assets/images/calamar.png')}
            style={styles.calamar}
            resizeMode="contain"
            alt=""
          />
        </View>
      )}
      <ThemedText type="section" style={styles.texto}>
        {titulo}
      </ThemedText>
      <ThemedText themeColor="textSecondary" style={styles.texto}>
        {texto}
      </ThemedText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  circulo: {
    width: 128,
    height: 128,
    borderRadius: Radio.grande,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  calamar: { width: 92, height: 93 },
  texto: { textAlign: 'center', maxWidth: 360 },
});
