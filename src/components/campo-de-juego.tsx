import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';

import { Colors } from '@/constants/theme';

const FRANJA = 68;
const INCLINACION = 14;

type CespedProps = {
  deNoche?: boolean;
  /** Lo que mide el césped que tiene justo encima, para que las franjas sigan rectas. */
  sigueA?: number;
};

/** Césped recién cortado, a franjas. Llena el bloque en el que está. Es decorativo. */
export function Cesped({ deNoche, sigueA = 0 }: CespedProps) {
  const desvio = -sigueA * Math.tan((INCLINACION * Math.PI) / 180);
  // Cada dibujo con su nombre: en la web, uno oculto dejaría sin motivo a los demás.
  const id = `cesped${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { cesped, franja, ink } = Colors.light;
  return (
    <View aria-hidden style={[StyleSheet.absoluteFill, styles.quieto]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id={id}
            width={FRANJA * 2}
            height={FRANJA * 2}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${desvio} 0) skewX(-${INCLINACION})`}>
            <Rect width={FRANJA * 2} height={FRANJA * 2} fill={deNoche ? ink : cesped} />
            <Rect width={FRANJA} height={FRANJA * 2} fill={deNoche ? '#0D3D29' : franja} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Portería vista de frente, con su red. El contenido va dentro, delante de la red. */
export function Red() {
  const id = `red${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View aria-hidden style={[StyleSheet.absoluteFill, styles.quieto]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={26} height={26} patternUnits="userSpaceOnUse">
            <Path
              d="M0 13L13 0L26 13L13 26Z"
              fill="none"
              stroke={Colors.light.cal}
              strokeOpacity={0.34}
              strokeWidth={1.5}
            />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ quieto: { pointerEvents: 'none', overflow: 'hidden' } });
