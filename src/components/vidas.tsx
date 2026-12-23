import { use } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { SuperficieContext } from '@/components/superficie';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { textoVidas, type MisVidas } from '@/lib/grupos';

/** El calamar del icono, simplificado para verse en pequeño. Dibujo de 24 × 24. */
export const CALAMAR = {
  cuerpo:
    'M12 2C15.2 3.4 17.2 7 17.2 10.4C17.2 13.4 15.2 14.9 12 14.9C8.8 14.9 6.8 13.4 6.8 10.4C6.8 7 8.8 3.4 12 2Z M9.4 3.7C6.7 3.6 4.5 5.4 3.8 8.4C5.5 7.7 6.6 7.8 7.2 8.3Z M14.6 3.7C17.3 3.6 19.5 5.4 20.2 8.4C18.5 7.7 17.4 7.8 16.8 8.3Z',
  patas:
    'M8.2 14C7.2 17 6.6 19.6 4 19.8 M10.7 15C10.5 18 10.4 19.6 9.2 21.6 M13.3 15C13.5 18 13.6 19.6 14.8 21.6 M15.8 14C16.8 17 17.4 19.6 20 19.8',
  ojos: 'M9.9 10.6h.01 M14.1 10.6h.01',
};

type VidasProps = {
  vidas: MisVidas;
  /** En la cabecera, que es oscura también en el modo claro. */
  enCabecera?: boolean;
};

/** Mis vidas en un juego: un calamar lleno por cada una que me queda y vacío por cada gastada. */
export function Vidas({ vidas: { quedan, total }, enCabecera = false }: VidasProps) {
  const superficie = use(SuperficieContext);
  const modoOscuro = useColorScheme() === 'dark';
  const oscuro = enCabecera || (superficie ? superficie === 'oscura' : modoOscuro);
  const { ink, primary } = Colors.light;
  const [lleno, ojos, vacio] = oscuro
    ? [primary, ink, '#7D8773']
    : [ink, primary, superficie === 'lima' ? '#5E7A12' : '#8C9581'];
  return (
    <View
      role="img"
      aria-label={`${quedan === 1 ? 'Te queda' : 'Te quedan'} ${quedan} de ${textoVidas(total)}`}
      style={styles.vidas}>
      {Array.from({ length: total }, (_, i) => {
        const queda = i < quedan;
        const color = queda ? lleno : vacio;
        return (
          <Svg key={i} aria-hidden width={18} height={18} viewBox="0 0 24 24" fill="none">
            <Path d={CALAMAR.patas} stroke={color} strokeWidth={2} strokeLinecap="round" />
            <Path
              d={CALAMAR.cuerpo}
              fill={queda ? color : 'none'}
              stroke={color}
              strokeWidth={queda ? 0.8 : 1.6}
              strokeLinejoin="round"
            />
            {queda && (
              <Path d={CALAMAR.ojos} stroke={ojos} strokeWidth={2.8} strokeLinecap="round" />
            )}
          </Svg>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ vidas: { flexDirection: 'row', gap: 2 } });
