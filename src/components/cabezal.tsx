import type { PropsWithChildren, ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Azulejos } from '@/components/azulejos';
import { Superficie, type Fondo } from '@/components/superficie';
import { ThemedText } from '@/components/themed-text';
import { CALAMAR } from '@/components/vidas';
import { CALAMAR_ASOMA, Colors, MaxContentWidth, MaxFormWidth, Spacing } from '@/constants/theme';

type CabezalProps = PropsWithChildren<{
  titulo: string;
  /** Línea pequeña encima del título. */
  sobre?: string;
  nivel?: 1 | 2;
  /** Azul para lo normal y oscuro para quien ha caído. */
  fondo?: Fondo;
  /** Un calamar entero, uno caído o nada. */
  dibujo?: 'calamar' | 'caido' | null;
  /** Una foto delante del título. */
  foto?: ReactNode;
  /** Más pequeño, para nombres largos. */
  tituloLargo?: boolean;
  /** Con el mismo ancho que los formularios. */
  estrecho?: boolean;
  /** La pantalla no tiene barra encima: deja sitio a la del móvil. */
  sinBarra?: boolean;
}>;

/** Banda de lado a lado con la que empieza una pantalla. Va en `cabezal` de `Pantalla`. */
export function Cabezal({
  titulo,
  sobre,
  nivel = 1,
  fondo = 'marca',
  dibujo = 'calamar',
  foto,
  tituloLargo,
  estrecho,
  sinBarra,
  children,
}: CabezalProps) {
  const insets = useSafeAreaInsets();
  return (
    <>
      {sinBarra && <View style={{ height: insets.top, backgroundColor: Colors.light.ink }} />}
      <Superficie fondo={fondo} style={styles.banda}>
        <View style={[styles.centro, estrecho && styles.estrecho]}>
          {foto && <View style={styles.foto}>{foto}</View>}
          <View style={styles.textos}>
            {sobre && (
              <ThemedText type="smallBold" themeColor="accent">
                {sobre}
              </ThemedText>
            )}
            <ThemedText
              type={tituloLargo ? 'subtitle' : 'title'}
              role="heading"
              aria-level={nivel}
              style={!tituloLargo && styles.titulo}
              {...(!tituloLargo && { dataSet: { cabezal: 'titulo' } })}>
              {titulo}
            </ThemedText>
            {children}
          </View>
          {dibujo === 'calamar' && (
            <Image
              source={require('@/assets/images/calamar.png')}
              style={styles.calamar}
              resizeMode="contain"
              alt=""
            />
          )}
          {dibujo === 'caido' && <Caido />}
        </View>
        <View style={styles.cenefa}>
          <Azulejos />
        </View>
      </Superficie>
    </>
  );
}

/** El contorno con el que se dibuja a quien ya no sigue, también en la portada. */
function Caido() {
  const { caido } = Colors.oscura;
  return (
    <View aria-hidden style={styles.caido}>
      <Svg width="100%" height="100%" viewBox="1 1 22 22" fill="none">
        <Path d={CALAMAR.patas} stroke={caido} strokeWidth={1} strokeLinecap="round" />
        <Path
          d={CALAMAR.cuerpo}
          fill={Colors.oscura.background}
          stroke={caido}
          strokeWidth={1}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  banda: { zIndex: 1, width: '100%', alignItems: 'center' },
  centro: {
    width: '100%',
    maxWidth: MaxContentWidth + 2 * Spacing.three,
    paddingHorizontal: Spacing.three,
    // El calamar se sienta por delante de la cenefa.
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  estrecho: { maxWidth: MaxFormWidth + 2 * Spacing.three },
  cenefa: { width: '100%' },
  foto: { paddingVertical: Spacing.four },
  textos: { flex: 1, minWidth: 0, gap: Spacing.two, paddingVertical: Spacing.four },
  titulo: { fontSize: 40, lineHeight: 42 },
  // Asoma por debajo de la banda. `Pantalla` deja ese hueco para que no tape nada.
  calamar: {
    width: 112,
    height: 113,
    alignSelf: 'flex-end',
    marginTop: Spacing.three,
    top: CALAMAR_ASOMA,
    pointerEvents: 'none',
  },
  caido: { width: 100, height: 100 },
});
