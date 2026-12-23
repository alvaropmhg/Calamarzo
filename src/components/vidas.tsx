import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { TRAZOS } from '@/components/icono';
import { useTheme } from '@/hooks/use-theme';
import { textoVidas, type MisVidas } from '@/lib/grupos';

const CALAMAR =
  'M12 2C15.2 3.4 17.2 7 17.2 10.4C17.2 13.4 15.2 14.9 12 14.9C8.8 14.9 6.8 13.4 6.8 10.4C6.8 7 8.8 3.4 12 2Z M9.4 3.7C6.7 3.6 4.5 5.4 3.8 8.4C5.5 7.7 6.6 7.8 7.2 8.3Z M14.6 3.7C17.3 3.6 19.5 5.4 20.2 8.4C18.5 7.7 17.4 7.8 16.8 8.3Z';
const PATAS =
  'M8.2 14C7.2 17 6.6 19.6 4 19.8 M10.7 15C10.5 18 10.4 19.6 9.2 21.6 M13.3 15C13.5 18 13.6 19.6 14.8 21.6 M15.8 14C16.8 17 17.4 19.6 20 19.8';
const OJOS = 'M9.9 10.6h.01 M14.1 10.6h.01';

type VidasProps = { vidas: MisVidas; lado?: number; sobreOscuro?: boolean };

/** Mis vidas en un juego: llenas las que me quedan y vacías las gastadas. */
export function Vidas({ vidas: { quedan, total }, lado = 16, sobreOscuro = false }: VidasProps) {
  const theme = useTheme();
  const estilo = (globalThis as any).localStorage?.getItem('estilo') ?? 'rojo';
  const oscuro = sobreOscuro || theme.text === '#F6F9F1';
  const vacio = oscuro ? '#7D8773' : '#A3AB98';
  const lima = '#BDF22C';
  const borde = oscuro ? lima : '#456900';
  return (
    <View
      role="img"
      aria-label={`Te quedan ${quedan} de ${textoVidas(total)}`}
      style={styles.vidas}>
      {Array.from({ length: total }, (_, i) => {
        const llena = i < quedan;
        const tinta = oscuro ? lima : '#10160C';
        const colores: Record<string, [string, string]> = {
          rojo: oscuro ? ['#FF6B61', '#FF6B61'] : ['#D93A30', '#D93A30'],
          lima: [lima, borde],
          calamar: [tinta, tinta],
        };
        const [fondo, linea] = llena ? colores[estilo] : ['none', vacio];
        return (
          <Svg key={i} aria-hidden width={estilo === 'calamar' ? lado + 3 : lado} height={estilo === 'calamar' ? lado + 3 : lado} viewBox="0 0 24 24" fill="none">
            {estilo === 'calamar' ? (
              <>
                <Path d={PATAS} stroke={linea} strokeWidth={2} strokeLinecap="round" />
                <Path
                  d={CALAMAR}
                  fill={fondo}
                  stroke={linea}
                  strokeWidth={estilo === 'calamar' && llena ? 0.8 : 1.6}
                  strokeLinejoin="round"
                />
                {llena && (
                  <Path d={OJOS} stroke={oscuro ? '#10160C' : lima} strokeWidth={2.8} strokeLinecap="round" />
                )}
              </>
            ) : (
              <Path
                d={TRAZOS.corazon}
                fill={fondo}
                stroke={linea}
                strokeWidth={2}
                strokeLinejoin="round"
              />
            )}
          </Svg>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ vidas: { flexDirection: 'row', gap: 2 } });
