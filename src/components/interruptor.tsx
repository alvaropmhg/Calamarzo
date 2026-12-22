import { StyleSheet, Switch, View, type SwitchProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type InterruptorProps = Omit<SwitchProps, 'style'> & { etiqueta: string; ayuda: string };

export function Interruptor({ etiqueta, ayuda, ...props }: InterruptorProps) {
  return (
    <View style={styles.fila}>
      <Switch aria-label={etiqueta} {...props} />
      <View style={styles.textos}>
        <ThemedText type="smallBold">{etiqueta}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {ayuda}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  textos: { flex: 1 },
});
