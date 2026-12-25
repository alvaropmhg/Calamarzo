import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tono = 'normal' | 'bien' | 'mal' | 'oro';

const COLORES: Record<Tono, { fondo: ThemeColor; texto: ThemeColor }> = {
  normal: { fondo: 'backgroundSelected', texto: 'textSecondary' },
  bien: { fondo: 'primarySoft', texto: 'accent' },
  mal: { fondo: 'errorSoft', texto: 'error' },
  oro: { fondo: 'goldSoft', texto: 'gold' },
};

export function Etiqueta({ children, tono = 'normal' }: { children: string; tono?: Tono }) {
  const theme = useTheme();
  const { fondo, texto } = COLORES[tono];
  return (
    <View style={[styles.etiqueta, { backgroundColor: theme[fondo] }]}>
      <ThemedText style={styles.texto} themeColor={texto}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: { paddingHorizontal: Spacing.two + Spacing.half, paddingVertical: 3, borderRadius: Radio.pequeno },
  texto: { fontSize: 12, lineHeight: 16, fontWeight: 700 },
});
