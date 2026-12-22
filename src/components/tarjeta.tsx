import type { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export function Tarjeta({ titulo, children }: PropsWithChildren<{ titulo: string }>) {
  return (
    <ThemedView type="backgroundElement" style={styles.tarjeta}>
      <ThemedText role="heading" aria-level={2} style={styles.titulo}>
        {titulo}
      </ThemedText>
      {children}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  tarjeta: { padding: Spacing.four, borderRadius: Spacing.three, gap: Spacing.two },
  titulo: { fontSize: 18, fontWeight: 700 },
});
