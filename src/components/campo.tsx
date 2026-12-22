import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CampoProps = Omit<TextInputProps, 'style'> & { etiqueta: string; ayuda?: string };

export function Campo({ etiqueta, ayuda, ...props }: CampoProps) {
  const theme = useTheme();
  return (
    <View style={styles.campo}>
      <ThemedText type="smallBold">{etiqueta}</ThemedText>
      <TextInput
        aria-label={etiqueta}
        placeholderTextColor={theme.textSecondary}
        {...props}
        style={[styles.entrada, { color: theme.text, borderColor: theme.textSecondary }]}
      />
      {ayuda && (
        <ThemedText type="small" themeColor="textSecondary">
          {ayuda}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  campo: { gap: Spacing.one },
  entrada: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    // Con menos de 16, el iPhone amplía la página al escribir.
    fontSize: 16,
  },
});
