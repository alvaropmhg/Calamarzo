import { Pressable, StyleSheet, View } from 'react-native';

import { AyudaEquipo, textoAyuda } from '@/components/ayuda-equipo';
import { Camiseta } from '@/components/camiseta';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Ayuda } from '@/lib/juego';

type BotonEquipoProps = {
  equipo: { id: number; nombre_corto: string };
  ayuda?: Ayuda;
  elegido: boolean;
  usado: boolean;
  disabled: boolean;
  onPress: () => void;
};

/** Medio partido: la camiseta de un equipo y cómo va, para elegirlo. */
export function BotonEquipo({
  equipo,
  ayuda,
  elegido,
  usado,
  disabled,
  onPress,
}: BotonEquipoProps) {
  const theme = useTheme();
  const titulo = `${elegido ? '✓ ' : ''}${equipo.nombre_corto}${usado ? ' (usado)' : ''}`;
  return (
    <Pressable
      role="button"
      aria-label={ayuda ? `${titulo}, ${textoAyuda(ayuda)}` : titulo}
      aria-pressed={elegido}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.boton,
        {
          backgroundColor: elegido ? theme.primary : theme.backgroundElement,
          borderColor: elegido ? theme.primary : theme.border,
        },
        disabled && styles.atenuado,
        pressed && styles.pulsado,
      ]}>
      <Camiseta equipoId={equipo.id} lado={28} />
      <View style={styles.textos}>
        <ThemedText
          type="smallBold"
          themeColor={elegido ? 'onPrimary' : 'text'}
          style={styles.nombre}>
          {titulo}
        </ThemedText>
        {ayuda && <AyudaEquipo ayuda={ayuda} elegido={elegido} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    flex: 1,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one + Spacing.half,
    padding: Spacing.one + Spacing.half,
    borderWidth: 1,
    borderRadius: Radio.medio,
  },
  textos: { flex: 1, minWidth: 0, gap: Spacing.half },
  nombre: { fontSize: 13, lineHeight: 17 },
  atenuado: { opacity: 0.5 },
  pulsado: { opacity: 0.8 },
});
