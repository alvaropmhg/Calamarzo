import type { PropsWithChildren, ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Superficie, type Fondo } from '@/components/superficie';
import { ThemedText } from '@/components/themed-text';
import { CALAMAR } from '@/components/vidas';
import { Colors, MaxContentWidth, MaxFormWidth, Spacing } from '@/constants/theme';

type CabezalProps = PropsWithChildren<{
  titulo: string;
  /** Línea pequeña encima del título. */
  sobre?: string;
  nivel?: 1 | 2;
  /** Lima para lo normal y oscuro para quien ha caído. */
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
  fondo = 'lima',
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
  banda: { width: '100%', alignItems: 'center', paddingHorizontal: Spacing.three },
  centro: {
    width: '100%',
    maxWidth: MaxContentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  estrecho: { maxWidth: MaxFormWidth },
  foto: { paddingVertical: Spacing.four },
  textos: { flex: 1, minWidth: 0, gap: Spacing.two, paddingVertical: Spacing.four },
  titulo: { fontSize: 46, lineHeight: 46 },
  // Apoyado en el borde de la banda, como en la portada.
  calamar: { width: 112, height: 113, alignSelf: 'flex-end', marginTop: Spacing.three },
  caido: { width: 100, height: 100 },
});
