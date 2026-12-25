import type { PropsWithChildren, ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Cesped } from '@/components/campo-de-juego';
import { Camiseta } from '@/components/camiseta';
import { Superficie, type Fondo } from '@/components/superficie';
import { TarjetaRoja } from '@/components/tarjeta-arbitro';
import { ThemedText } from '@/components/themed-text';
import { CALAMAR } from '@/components/vidas';
import { CALAMAR_ASOMA, Colors, MaxContentWidth, MaxFormWidth, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

type CabezalProps = PropsWithChildren<{
  titulo: string;
  /** Línea pequeña encima del título. */
  sobre?: string;
  nivel?: 1 | 2;
  /** Césped de día para lo normal y de noche para quien ha caído. */
  fondo?: Fondo;
  /** Un calamar entero, uno caído o nada. */
  dibujo?: 'calamar' | 'caido' | null;
  /** La camiseta de un equipo en el centro del campo, en lugar del dibujo. */
  camiseta?: number;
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
  fondo = 'campo',
  camiseta,
  dibujo = camiseta === undefined ? 'calamar' : null,
  foto,
  tituloLargo,
  estrecho,
  sinBarra,
  children,
}: CabezalProps) {
  const insets = useSafeAreaInsets();
  const oscuro = useColorScheme() === 'dark';
  return (
    <>
      {sinBarra && <View style={{ height: insets.top, backgroundColor: Colors.light.ink }} />}
      <Superficie fondo={fondo} style={styles.banda}>
        <Cesped deNoche={fondo === 'oscura'} />
        <View aria-hidden style={styles.lineas}>
          <View style={[styles.centro, estrecho && styles.estrecho, styles.campo]}>
            {/* El centro del campo, con el calamar en el punto de saque. */}
            {(dibujo || camiseta !== undefined) && (
              <>
                <View style={styles.circulo} />
                <View style={styles.medio} />
              </>
            )}
          </View>
          <View style={styles.cal} />
        </View>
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
              style={tituloLargo ? styles.tituloLargo : styles.titulo}
              {...(!tituloLargo && { dataSet: { cabezal: 'titulo' } })}>
              {titulo}
            </ThemedText>
            {children}
          </View>
          {dibujo === 'calamar' && (
            <Image
              // Sobre el fondo oscuro, sin el contorno no se verían las patas.
              source={
                oscuro
                  ? require('@/assets/images/calamar-contorno.png')
                  : require('@/assets/images/calamar.png')
              }
              style={[styles.calamar, oscuro && styles.contorno]}
              resizeMode="contain"
              alt=""
            />
          )}
          {dibujo === 'caido' && <Caido />}
          {camiseta !== undefined && (
            <View aria-hidden style={styles.camiseta}>
              <Camiseta equipoId={camiseta} lado={100} />
            </View>
          )}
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
      <View style={styles.roja}>
        <TarjetaRoja alto={44} />
      </View>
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

/** La cal del campo, algo gastada para que no compita con el título. */
const LINEA = 'rgba(255, 255, 255, 0.55)';

const styles = StyleSheet.create({
  banda: { zIndex: 1, width: '100%', alignItems: 'center' },
  centro: {
    width: '100%',
    maxWidth: MaxContentWidth + 2 * Spacing.three,
    paddingHorizontal: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  estrecho: { maxWidth: MaxFormWidth + 2 * Spacing.three },
  lineas: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  campo: { height: '100%' },
  circulo: {
    position: 'absolute',
    right: Spacing.three + 56 - 86,
    bottom: -44,
    width: 172,
    height: 172,
    borderRadius: 86,
    borderWidth: 3,
    borderColor: LINEA,
  },
  medio: {
    position: 'absolute',
    right: Spacing.three + 56 - 1.5,
    top: 0,
    bottom: 0,
    width: 3,
    backgroundColor: LINEA,
  },
  cal: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 4, backgroundColor: LINEA },
  foto: { paddingVertical: Spacing.four },
  textos: { flex: 1, minWidth: 0, gap: Spacing.two, paddingVertical: Spacing.four },
  titulo: { fontSize: 42, lineHeight: 50, textTransform: 'uppercase' },
  tituloLargo: { textTransform: 'uppercase' },
  // Asoma por debajo de la banda. `Pantalla` deja ese hueco para que no tape nada.
  calamar: {
    width: 112,
    height: 113,
    alignSelf: 'flex-end',
    marginTop: Spacing.three,
    top: CALAMAR_ASOMA,
    pointerEvents: 'none',
  },
  // El mismo calamar, con 3 puntos más por cada lado para el contorno.
  contorno: { width: 118, height: 119, margin: -3, marginTop: Spacing.three - 3 },
  camiseta: {
    width: 112,
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginBottom: Spacing.three,
  },
  caido: { width: 112, height: 112, alignSelf: 'flex-end', marginBottom: Spacing.three },
  roja: { position: 'absolute', right: -6, top: -6, zIndex: 1 },
});
