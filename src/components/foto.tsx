import { Image, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

type FotoProps = { uri?: string; nombre: string; lado?: number };

/** Foto redonda, o la inicial del nombre. Es decorativa: el nombre siempre va escrito al lado. */
export function Foto({ uri, nombre, lado = 32 }: FotoProps) {
  const theme = useTheme();
  const medidas = { width: lado, height: lado, borderRadius: lado / 2 };
  return (
    <View
      aria-hidden
      style={[styles.marco, medidas, { backgroundColor: theme.backgroundSelected }]}>
      {uri ? (
        <Image source={{ uri }} style={medidas} />
      ) : (
        <ThemedText style={{ fontSize: lado * 0.45, lineHeight: lado, fontWeight: 700 }}>
          {[...nombre][0]?.toUpperCase()}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  marco: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
