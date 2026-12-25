import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { CALAMAR } from '@/components/vidas';
import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Dibujos de línea de 24 × 24. */
export const TRAZOS = {
  grupos:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18 14.4c2.1.8 3.5 2.8 3.5 5.6',
  calendario:
    'M5 5h14a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 5 5Z M3.5 10h17 M8 3v4 M16 3v4',
  perfil: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5',
  ajustes:
    'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z M9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
  chat: 'M4 5h16v11H11l-4.5 4v-4H4Z',
  trofeo:
    'M7.5 4h9v5a4.5 4.5 0 0 1-9 0Z M7.5 5.5H4V7a3 3 0 0 0 3.5 3 M16.5 5.5H20V7a3 3 0 0 1-3.5 3 M12 13.5V17 M8.5 20h7 M10 17h4v3h-4Z',
  mas: 'M12 5v14 M5 12h14',
  entrar: 'M14 4h5v16h-5 M4 12h10 M10 8l4 4-4 4',
  salir: 'M10 4H5v16h5 M9 12h11 M16 8l4 4-4 4',
  anterior: 'M15 5l-7 7 7 7',
  atras: 'M20 12H4 M11 5l-7 7 7 7',
  ordenar: 'M8 20V4 M4 8l4-4 4 4 M16 4v16 M12 16l4 4 4-4',
  subir: 'M5 15l7-7 7 7',
  bajar: 'M5 9l7 7 7-7',
  siguiente: 'M9 5l7 7-7 7',
  listo: 'M5 12.5l4.5 4.5L19 7.5',
  copiar: 'M9 9h11v11H9Z M15 9V4H4v11h5',
  campana: 'M6 16V10.5a6 6 0 0 1 12 0V16l1.5 2h-15Z M10 21h4',
  reloj: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Z M12 7.5V12l3 2',
  calamar: `${CALAMAR.cuerpo} ${CALAMAR.patas}`,
  corazon: 'M12 20s-8-4.8-8-10.4A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.6C20 15.2 12 20 12 20Z',
  cerrar: 'M6 6l12 12 M18 6L6 18',
  medalla: 'M12 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Z M8.5 13.5L7 21l5-2.5L17 21l-1.5-7.5',
  compartir: 'M12 15V3 M8 6.5L12 3l4 3.5 M8 10H5.5v11h13V10H16',
  menu: 'M12 5.5a.6.6 0 1 0 0-1.2.6.6 0 0 0 0 1.2Z M12 12.6a.6.6 0 1 0 0-1.2.6.6 0 0 0 0 1.2Z M12 19.7a.6.6 0 1 0 0-1.2.6.6 0 0 0 0 1.2Z',
  anadir:
    'M5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4Z M12 8.5v7 M8.5 12h7',
  navegador:
    'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Z M3.5 12h17 M12 3.5c5 5 5 12 0 17 M12 3.5c-5 5-5 12 0 17',
  bandera: 'M6 21V4 M6 5h12l-2.5 4L18 13H6',
  enviar: 'M4 12l16-7-6 15-3-6Z',
} as const;

export type NombreIcono = keyof typeof TRAZOS;

type IconoProps = { nombre: NombreIcono; lado?: number; color?: ThemeColor; tinte?: ColorValue };

/** Icono decorativo: el botón o el texto que lo acompaña lleva el nombre. */
export function Icono({ nombre, lado = 22, color = 'text', tinte }: IconoProps) {
  const theme = useTheme();
  return (
    <Svg aria-hidden width={lado} height={lado} viewBox="0 0 24 24" fill="none">
      <Path
        d={TRAZOS[nombre]}
        stroke={tinte ?? theme[color]}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
