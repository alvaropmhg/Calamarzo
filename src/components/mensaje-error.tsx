import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function MensajeError({ children }: { children: string | null }) {
  const theme = useTheme();
  return children ? (
    <View style={[styles.caja, { backgroundColor: theme.errorSoft }]}>
      <ThemedText type="small" role="alert" themeColor="error">
        {children}
      </ThemedText>
    </View>
  ) : null;
}

const styles = StyleSheet.create({
  caja: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radio.pequeno,
  },
});
