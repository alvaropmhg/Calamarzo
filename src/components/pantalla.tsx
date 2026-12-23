import { useHeaderHeight } from 'expo-router/react-navigation';
import type { PropsWithChildren, ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CALAMAR_ASOMA, MaxContentWidth, MaxFormWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type PantallaProps = PropsWithChildren<{
  /** Banda de lado a lado encima del contenido. */
  cabezal?: ReactNode;
  /** Deja sitio a la barra del móvil. */
  sinCabecera?: boolean;
  /** Más estrecha, para formularios. */
  estrecha?: boolean;
}>;

/** Página con desplazamiento y contenido centrado. */
export function Pantalla({ children, cabezal, sinCabecera, estrecha }: PantallaProps) {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const altoCabecera = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      style={styles.pagina}
      behavior="padding"
      keyboardVerticalOffset={altoCabecera}>
      <ScrollView
        style={{ backgroundColor: theme.background }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.contenido,
          {
            paddingTop: sinCabecera ? insets.top + Spacing.six : 0,
            paddingBottom: insets.bottom + Spacing.five,
          },
        ]}>
        {cabezal}
        <View style={[styles.margenes, cabezal != null && styles.bajoCabezal]}>
          <View style={[styles.columna, estrecha && styles.estrecha]} {...entrada}>
            {children}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** En la web, global.css anima la entrada de lo que lleva esta marca. */
const entrada = { dataSet: { entrada: 'true' } };

const styles = StyleSheet.create({
  pagina: { flex: 1 },
  contenido: { flexGrow: 1, alignItems: 'center' },
  margenes: {
    width: '100%',
    flexGrow: 1,
    alignItems: 'center',
    padding: Spacing.three,
    paddingTop: Spacing.three + Spacing.one,
    paddingBottom: 0,
  },
  bajoCabezal: { paddingTop: CALAMAR_ASOMA + Spacing.one },
  columna: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  estrecha: { maxWidth: MaxFormWidth },
});
