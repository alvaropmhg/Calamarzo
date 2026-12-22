import type { PropsWithChildren } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Icono, type NombreIcono } from '@/components/icono';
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

type VacioProps = PropsWithChildren<{ icono: NombreIcono; titulo: string; texto: string }>;

/** Para cuando todavía no hay nada que enseñar. Dentro puede llevar botones. */
export function Vacio({ icono, titulo, texto, children }: VacioProps) {
  const theme = useTheme();
  return (
    <View style={styles.centro}>
      <View style={[styles.icono, { backgroundColor: theme.primarySoft }]}>
        <Icono nombre={icono} lado={28} color="accent" />
      </View>
      <ThemedText type="heading" style={styles.texto}>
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
  icono: {
    width: 64,
    height: 64,
    borderRadius: Radio.grande,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  texto: { textAlign: 'center', maxWidth: 360 },
});
