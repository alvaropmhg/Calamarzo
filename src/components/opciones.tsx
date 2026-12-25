import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type OpcionesProps<T extends string | number> = {
  etiqueta: string;
  opciones: { valor: T; titulo: string }[];
  valor: T;
  onCambio: (valor: T) => void;
};

/** Elegir una entre pocas opciones, todas a la vista. */
export function Opciones<T extends string | number>({
  etiqueta,
  opciones,
  valor,
  onCambio,
}: OpcionesProps<T>) {
  const theme = useTheme();
  return (
    <View style={styles.campo}>
      <ThemedText type="smallBold">{etiqueta}</ThemedText>
      <View role="radiogroup" aria-label={etiqueta} style={styles.lista}>
        {opciones.map((opcion) => {
          const elegida = opcion.valor === valor;
          return (
            <Pressable
              key={opcion.valor}
              role="radio"
              aria-checked={elegida}
              onPress={() => onCambio(opcion.valor)}
              style={({ pressed }) => [
                styles.opcion,
                {
                  backgroundColor: elegida ? theme.primary : theme.backgroundElement,
                  borderColor: elegida ? theme.primaryBorde : theme.border,
                },
                pressed && styles.pulsada,
              ]}>
              <ThemedText style={styles.texto} themeColor={elegida ? 'onPrimary' : 'text'}>
                {opcion.titulo}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  campo: { gap: Spacing.one },
  lista: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  opcion: {
    flexGrow: 1,
    minWidth: 48,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    borderRadius: Radio.medio,
    borderWidth: 1.5,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulsada: { opacity: 0.8 },
  texto: { fontWeight: 700, textAlign: 'center' },
});
