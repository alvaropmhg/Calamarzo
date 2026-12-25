import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { LineaDeMarco, usePlaca } from '@/components/marco';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type TarjetaProps = PropsWithChildren<{ titulo?: string }>;

export function Tarjeta({ titulo, children }: TarjetaProps) {
  const placa = usePlaca();
  return (
    <View
      style={[placa, styles.tarjeta]}>
      <LineaDeMarco />
      {titulo && (
        <ThemedText type="section" role="heading" aria-level={2}>
          {titulo}
        </ThemedText>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    padding: Spacing.three + Spacing.one,
    gap: Spacing.three - Spacing.one,
  },
});
