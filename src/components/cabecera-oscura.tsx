import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Bloque destacado con las líneas del centro de un campo de fútbol al fondo. */
export function CabeceraOscura({ children }: PropsWithChildren) {
  const theme = useTheme();
  return (
    <View style={[styles.bloque, { backgroundColor: theme.ink, borderColor: theme.inkBorder }]}>
      <View aria-hidden style={styles.campo}>
        <Svg width="100%" height="100%" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice">
          <Path d="M100 -100 V300" stroke={theme.inkBorder} strokeWidth={3} />
          <Circle cx={100} cy={100} r={62} stroke={theme.inkBorder} strokeWidth={3} fill="none" />
          <Circle cx={100} cy={100} r={6} fill={theme.primary} />
        </Svg>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: {
    padding: Spacing.four,
    borderRadius: Radio.grande,
    borderWidth: 1,
    gap: Spacing.two,
    overflow: 'hidden',
  },
  campo: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    // El balón queda en el margen, para que no tape el texto.
    right: -168,
    width: 360,
    pointerEvents: 'none',
  },
});
