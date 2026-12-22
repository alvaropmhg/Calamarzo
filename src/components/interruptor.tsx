import { StyleSheet, Switch, View, type SwitchProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type InterruptorProps = Omit<SwitchProps, 'style'> & { etiqueta: string; ayuda: string };

export function Interruptor({ etiqueta, ayuda, ...props }: InterruptorProps) {
  const theme = useTheme();
  return (
    <View style={styles.fila}>
      <View style={styles.textos}>
        <ThemedText type="smallBold">{etiqueta}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {ayuda}
        </ThemedText>
      </View>
      <Switch
        aria-label={etiqueta}
        trackColor={{ true: theme.accent, false: theme.textSecondary }}
        thumbColor="#FFFFFF"
        // Solo web: sin esto, el botón encendido sale con otro color.
        {...{ activeThumbColor: '#FFFFFF' }}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  textos: { flex: 1 },
});
