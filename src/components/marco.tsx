import { StyleSheet, View } from 'react-native';

import { Radio } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** La línea fina de dentro de una placa de azulejo. Va en un bloque con `placa`. */
export function LineaDeMarco() {
  const { marcoFino } = useTheme();
  return <View aria-hidden style={[styles.linea, { borderColor: marcoFino }]} />;
}

/** El borde de una placa de azulejo, como las de los nombres de las calles. */
export function usePlaca() {
  const { marco, backgroundElement } = useTheme();
  return { ...styles.placa, borderColor: marco, backgroundColor: backgroundElement };
}

const styles = StyleSheet.create({
  placa: { borderWidth: 2, borderRadius: Radio.grande },
  linea: {
    position: 'absolute',
    top: 3,
    right: 3,
    bottom: 3,
    left: 3,
    borderWidth: 1,
    borderRadius: Radio.pequeno,
    pointerEvents: 'none',
  },
});
