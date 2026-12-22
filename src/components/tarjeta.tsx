import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TarjetaProps = PropsWithChildren<{ titulo?: string }>;

export function Tarjeta({ titulo, children }: TarjetaProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.tarjeta,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}>
      {titulo && (
        <ThemedText type="heading" role="heading" aria-level={2}>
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
    borderRadius: Radio.grande,
    borderWidth: 1,
    gap: Spacing.three - Spacing.one,
  },
});
