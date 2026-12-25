import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, G, Path, Pattern, Rect } from 'react-native-svg';

const AZULEJO = 24;

type AzulejosProps = { filas?: number; lado?: number };

/** Cenefa de azulejos de lado a lado. Es decorativa. */
export function Azulejos({ filas = 1, lado = AZULEJO }: AzulejosProps) {
  // Cada dibujo con su nombre: en la web, uno oculto dejaría sin motivo a los demás.
  const id = `azulejo${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View aria-hidden style={{ width: '100%', height: lado * filas, pointerEvents: 'none' }}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={lado} height={lado} patternUnits="userSpaceOnUse">
            <G scale={lado / AZULEJO}>
              <Rect width={24} height={24} fill="#FFFFFF" />
              {/* Un cuarto de flor en cada esquina: se completa con los azulejos de al lado. */}
              <Path
                d="M0 0H10A10 10 0 0 1 0 10Z M24 0V10A10 10 0 0 1 14 0Z M24 24H14A10 10 0 0 1 24 14Z M0 24V14A10 10 0 0 1 10 24Z"
                fill="#1B3FC4"
              />
              <Path
                d="M0 0H4.5A4.5 4.5 0 0 1 0 4.5Z M24 0V4.5A4.5 4.5 0 0 1 19.5 0Z M24 24H19.5A4.5 4.5 0 0 1 24 19.5Z M0 24V19.5A4.5 4.5 0 0 1 4.5 24Z"
                fill="#FFCB3D"
              />
              <Path d="M12 7.5L16.5 12L12 16.5L7.5 12Z" fill="#FF6B4A" />
            </G>
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
