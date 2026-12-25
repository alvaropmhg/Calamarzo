import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icono, type NombreIcono } from '@/components/icono';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Segmento<T extends string> = { id: T; titulo: string; icono: NombreIcono };

type SegmentosProps<T extends string> = {
  opciones: Segmento<T>[];
  actual: T;
  onCambiar: (id: T) => void;
};

/** Pestañas dentro de una pantalla. */
export function Segmentos<T extends string>({ opciones, actual, onCambiar }: SegmentosProps<T>) {
  const theme = useTheme();
  return (
    <View style={[styles.barra, { backgroundColor: theme.ink, borderColor: theme.inkBorder }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.lista}
        contentContainerStyle={styles.contenido}
        role="tablist">
        {opciones.map(({ id, titulo, icono }) => {
          const activo = id === actual;
          return (
            <Pressable
              key={id}
              role="tab"
              aria-selected={activo}
              onPress={() => onCambiar(id)}
              style={[styles.pestana, { borderColor: activo ? theme.onInkAccent : 'transparent' }]}>
              <Icono nombre={icono} lado={18} color={activo ? 'onInkAccent' : 'onInkSecondary'} />
              <ThemedText type="smallBold" themeColor={activo ? 'onInkAccent' : 'onInkSecondary'}>
                {titulo}
              </ThemedText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { borderBottomWidth: 1, alignItems: 'center' },
  lista: { width: '100%', maxWidth: MaxContentWidth, flexGrow: 0 },
  contenido: { flexGrow: 1 },
  pestana: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    minHeight: 48,
    // Justo para que las cuatro del grupo quepan en los móviles más estrechos.
    paddingHorizontal: Spacing.one + Spacing.half,
    borderBottomWidth: 4,
  },
});
