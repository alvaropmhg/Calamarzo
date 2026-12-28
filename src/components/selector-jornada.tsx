import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

type SelectorJornadaProps = {
  /** Por ejemplo: "Jornada 7" o "Ida de octavos". */
  titulo: string;
  /** Sin función, el botón queda desactivado. */
  onAnterior?: () => void;
  onSiguiente?: () => void;
};

export function SelectorJornada({ titulo, onAnterior, onSiguiente }: SelectorJornadaProps) {
  return (
    <View style={styles.selector}>
      <Boton
        titulo="Jornada anterior"
        icono="anterior"
        soloIcono
        tipo="secundario"
        disabled={!onAnterior}
        onPress={onAnterior}
      />
      <ThemedText type="title" role="heading" aria-level={2} style={styles.titulo}>
        {titulo}
      </ThemedText>
      <Boton
        titulo="Jornada siguiente"
        icono="siguiente"
        soloIcono
        tipo="secundario"
        disabled={!onSiguiente}
        onPress={onSiguiente}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  selector: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  titulo: { flex: 1, textAlign: 'center', fontSize: 30, lineHeight: 42 },
});
