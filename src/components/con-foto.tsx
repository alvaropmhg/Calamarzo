import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { Foto } from '@/components/foto';
import { Spacing } from '@/constants/theme';

/** Una foto con su texto a la derecha. */
export function ConFoto({
  uri,
  nombre,
  children,
}: PropsWithChildren<{ uri?: string; nombre: string }>) {
  return (
    <View style={styles.fila}>
      <Foto uri={uri} nombre={nombre} />
      <View style={styles.texto}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  texto: { flex: 1 },
});
