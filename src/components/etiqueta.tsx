import { StyleSheet, View } from 'react-native';

import { TarjetaRoja } from '@/components/tarjeta-arbitro';
import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColor } from '@/constants/theme';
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
      {tono === 'mal' && <TarjetaRoja />}
      <ThemedText style={styles.texto} themeColor={texto}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
    paddingHorizontal: Spacing.two + Spacing.half,
    paddingVertical: 3,
    borderRadius: 99,
  },
  texto: { fontSize: 12, lineHeight: 16, fontWeight: 600 },
});
