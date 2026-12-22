import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CampoProps = Omit<TextInputProps, 'style'> & { etiqueta: string; ayuda?: string };

export function Campo({ etiqueta, ayuda, multiline, onFocus, onBlur, ...props }: CampoProps) {
  const theme = useTheme();
  const [activo, setActivo] = useState(false);
  return (
    <View style={styles.campo}>
      <ThemedText type="smallBold">{etiqueta}</ThemedText>
      <TextInput
        aria-label={etiqueta}
        placeholderTextColor={theme.textSecondary}
        multiline={multiline}
        {...props}
        onFocus={(evento) => {
          setActivo(true);
          onFocus?.(evento);
        }}
        onBlur={(evento) => {
          setActivo(false);
          onBlur?.(evento);
        }}
        style={[
          styles.entrada,
          multiline && styles.alta,
          {
            color: theme.text,
            backgroundColor: theme.backgroundElement,
            borderColor: activo ? theme.accent : theme.border,
          },
        ]}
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
  campo: { gap: Spacing.one + Spacing.half },
  entrada: {
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: Radio.medio,
    paddingHorizontal: Spacing.three,
    // Con menos de 16, el iPhone amplía la página al escribir.
    fontSize: 16,
  },
  alta: { minHeight: 96, paddingVertical: Spacing.three - Spacing.half, textAlignVertical: 'top' },
});
