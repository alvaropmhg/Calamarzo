import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { Icono, type NombreIcono } from '@/components/icono';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tipo = 'principal' | 'secundario' | 'peligro' | 'oscuro' | 'tinta' | 'contorno';

type BotonProps = Omit<PressableProps, 'children' | 'style'> & {
  titulo: string;
  tipo?: Tipo;
  icono?: NombreIcono;
  /** Imagen encima del título. */
  imagen?: ReactNode;
  /** Algo más debajo del título. */
  detalle?: ReactNode;
  /** Muestra que está trabajando y no deja pulsar otra vez. */
  cargando?: boolean;
  /** Enseña solo el icono; el título queda para los lectores de pantalla. */
  soloIcono?: boolean;
};

const COLORES: Record<Tipo, { fondo: ThemeColor; texto: ThemeColor; borde: ThemeColor }> = {
  principal: { fondo: 'primary', texto: 'onPrimary', borde: 'primary' },
  secundario: { fondo: 'backgroundElement', texto: 'text', borde: 'border' },
  oscuro: { fondo: 'ink', texto: 'onInk', borde: 'onInkSecondary' },
  // Sobre fondo lima: el importante y el otro.
  tinta: { fondo: 'ink', texto: 'onInk', borde: 'ink' },
  contorno: { fondo: 'primary', texto: 'onPrimary', borde: 'onPrimary' },
  peligro: { fondo: 'errorSoft', texto: 'error', borde: 'errorSoft' },
};

export function Boton({
  titulo,
  tipo = 'principal',
  icono,
  imagen,
  detalle,
  cargando,
  soloIcono,
  disabled,
  ...props
}: BotonProps) {
  const theme = useTheme();
  const { fondo, texto, borde } = COLORES[tipo];
  const parado = disabled || cargando;
  return (
    <Pressable
      role="button"
      aria-label={soloIcono ? titulo : undefined}
      aria-busy={cargando}
      disabled={parado}
      {...props}
      style={({ pressed }) => [
        styles.boton,
        imagen ? styles.columna : styles.fila,
        soloIcono && styles.cuadrado,
        { backgroundColor: theme[fondo], borderColor: theme[borde] },
        parado && styles.atenuado,
        pressed && styles.pulsado,
      ]}>
      {imagen}
      {cargando ? (
        <ActivityIndicator size="small" color={theme[texto]} />
      ) : (
        icono && <Icono nombre={icono} lado={20} color={texto} />
      )}
      {!soloIcono && (
        <ThemedText style={styles.texto} themeColor={texto}>
          {titulo}
        </ThemedText>
      )}
      {detalle}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radio.medio,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fila: { flexDirection: 'row', gap: Spacing.two },
  columna: { gap: Spacing.one },
  cuadrado: { width: 48, paddingHorizontal: 0 },
  atenuado: { opacity: 0.5 },
  pulsado: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  texto: { fontWeight: 600, textAlign: 'center', flexShrink: 1 },
});
