import { View } from 'react-native';

import { Colors } from '@/constants/theme';

/** La tarjeta roja de quien queda fuera. Es decorativa: al lado siempre se dice con palabras. */
export function TarjetaRoja({ alto = 12 }: { alto?: number }) {
  return (
    <View
      aria-hidden
      style={{
        width: alto * 0.72,
        height: alto,
        borderRadius: alto * 0.12,
        backgroundColor: Colors.light.roja,
        transform: [{ rotate: '10deg' }],
      }}
    />
  );
}
