import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type BotonProps = Omit<PressableProps, 'children' | 'style'> & {
  titulo: string;
  secundario?: boolean;
};

export function Boton({ titulo, secundario, disabled, ...props }: BotonProps) {
  const theme = useTheme();
  return (
    <Pressable
      role="button"
      disabled={disabled}
      {...props}
      style={({ pressed }) => [
        styles.boton,
        { backgroundColor: secundario ? theme.backgroundSelected : theme.text },
        (pressed || disabled) && styles.atenuado,
      ]}>
      <ThemedText style={styles.texto} themeColor={secundario ? 'text' : 'background'}>
        {titulo}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  atenuado: { opacity: 0.6 },
  texto: { fontWeight: 700, textAlign: 'center' },
});
