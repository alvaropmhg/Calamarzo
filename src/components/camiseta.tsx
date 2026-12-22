import { useId } from 'react';
import { View } from 'react-native';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import { CAMISETA_NEUTRA, CAMISETAS } from '@/lib/camisetas';

const SILUETA = 'M11 3 L4 7 L1 15 L7 17 L8 14 V29 H24 V14 L25 17 L31 15 L28 7 L21 3 Q16 9 11 3 Z';
const MANGAS = 'M9 3 L0 6 V18 H8 V9 Z M23 3 L32 6 V18 H24 V9 Z';
const BORDES = 'M11 3 Q16 9 21 3 M1 15 L7 17 M31 15 L25 17';

/** Camiseta con los colores de un equipo. Es decorativa: el nombre siempre va escrito al lado. */
export function Camiseta({ equipoId, lado = 28 }: { equipoId: number; lado?: number }) {
  const theme = useTheme();
  // Cada recorte necesita su propio id, y useId incluye signos que no valen en url(#…).
  const recorte = `camiseta${useId().replace(/\W/g, '')}`;
  const { color, borde, mangas, dibujo } = CAMISETAS[equipoId] ?? CAMISETA_NEUTRA;
  return (
    <View aria-hidden>
      <Svg width={lado} height={lado} viewBox="0 0 32 32">
        <Defs>
          <ClipPath id={recorte}>
            <Path d={SILUETA} />
          </ClipPath>
        </Defs>
        <G clipPath={`url(#${recorte})`}>
          <Rect width={32} height={32} fill={color} />
          {dibujo?.tipo === 'rayas' &&
            [2, 8, 14.5, 21, 27].map((x) => (
              <Rect key={x} x={x} width={3} height={32} fill={dibujo.color} />
            ))}
          {dibujo?.tipo === 'franja' && <Rect y={14} width={32} height={6} fill={dibujo.color} />}
          {dibujo?.tipo === 'banda' && (
            <Path d="M6 5 L26 25" stroke={dibujo.color} strokeWidth={5} />
          )}
          {mangas && <Path d={MANGAS} fill={mangas} />}
          <Path d={BORDES} stroke={borde} strokeWidth={3} fill="none" />
        </G>
        <Path
          d={SILUETA}
          fill="none"
          stroke={theme.textSecondary}
          strokeWidth={1}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
