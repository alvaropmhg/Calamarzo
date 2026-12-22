import { useHeaderHeight } from 'expo-router/react-navigation';
import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Página con desplazamiento y contenido centrado. `sinCabecera` deja sitio a la barra del móvil. */
export function Pantalla({ children, sinCabecera }: PropsWithChildren<{ sinCabecera?: boolean }>) {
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
            paddingTop: sinCabecera ? insets.top + Spacing.six : Spacing.four,
            paddingBottom: insets.bottom + Spacing.five,
          },
        ]}>
        <View style={styles.columna}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pagina: { flex: 1 },
  contenido: { flexGrow: 1, alignItems: 'center', paddingHorizontal: Spacing.four },
  columna: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
});
