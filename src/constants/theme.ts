/** Colores, letras y espacios de toda la app. Cambiar aquí el estilo lo cambia en todas partes. */

import '@/global.css';

import { Platform } from 'react-native';

/** Azul de los azulejos, amarillo de los rótulos y coral del calamar. */
const cobalto = '#1B3FC4';
const anil = '#0A1A52';
const amarillo = '#FFCB3D';
const coral = '#FF6B4A';

/** Lo que es igual en el modo claro y en el oscuro. */
const comun = {
  /** Contorno de un calamar que ya no sigue, sobre el fondo oscuro. */
  caido: '#6E82CC',
  /** Cabeceras y menú lateral. */
  ink: cobalto,
  inkBorder: '#3A5BDB',
  onInk: '#FFFFFF',
  onInkSecondary: '#CFDAFF',
  /** Lo elegido sobre las cabeceras. */
  onInkAccent: amarillo,
  marca: cobalto,
  /** Las vidas que quedan, sus ojos y las gastadas. */
  vida: coral,
  vidaOjos: anil,
} as const;

const claro = {
  ...comun,
  primary: cobalto,
  primaryBorde: '#0F2A8F',
  onPrimary: '#FFFFFF',
  text: anil,
  textSecondary: '#4C5A8A',
  background: '#FFFFFF',
  backgroundElement: '#FFFFFF',
  backgroundSelected: '#E6ECFF',
  /** El marco de azulejo de las tarjetas. */
  marco: cobalto,
  marcoFino: '#A9BCF7',
  border: '#8FA5EE',
  accent: cobalto,
  primarySoft: '#DFE7FF',
  gold: '#7A4B00',
  goldSoft: '#FFEBB0',
  error: '#B4231A',
  errorSoft: '#FFE0D9',
  vida: '#E8492A',
  vidaVacia: '#8796CC',
} as const;

const oscuro = {
  ...comun,
  primary: amarillo,
  primaryBorde: '#C98F00',
  onPrimary: anil,
  text: '#F3F6FF',
  textSecondary: '#B4C1F0',
  background: '#070F33',
  backgroundElement: '#0E1A4D',
  backgroundSelected: '#22327A',
  marco: '#4D6BE0',
  marcoFino: '#2A3D8F',
  border: '#4259B8',
  accent: '#A9BEFF',
  primarySoft: '#22327A',
  gold: amarillo,
  goldSoft: '#46380F',
  error: '#FFB1A3',
  errorSoft: '#551E22',
  vidaVacia: '#6E82CC',
} as const;

export const Colors = {
  light: claro,
  dark: oscuro,
  /** Dentro de un bloque azul. Aquí lo destacado es lo amarillo. */
  marca: {
    ...comun,
    primary: amarillo,
    primaryBorde: '#C98F00',
    onPrimary: anil,
    text: '#FFFFFF',
    textSecondary: '#DCE5FF',
    background: cobalto,
    backgroundElement: cobalto,
    backgroundSelected: '#3A5BDB',
    marco: '#FFFFFF',
    marcoFino: '#6F8BF0',
    border: '#FFFFFF',
    accent: amarillo,
    primarySoft: '#3A5BDB',
    gold: amarillo,
    goldSoft: '#3A5BDB',
    error: '#FFD5CC',
    errorSoft: '#7A1D2C',
    vida: amarillo,
    vidaVacia: '#A9BCF7',
  },
  /** Dentro de un bloque amarillo: lo que espera algo de ti o va en cabeza. */
  sol: {
    ...comun,
    primary: anil,
    primaryBorde: anil,
    onPrimary: '#FFFFFF',
    text: anil,
    textSecondary: '#3F3A20',
    background: amarillo,
    backgroundElement: amarillo,
    backgroundSelected: '#FFE596',
    marco: anil,
    marcoFino: '#B98600',
    border: anil,
    accent: anil,
    primarySoft: '#FFE596',
    gold: anil,
    goldSoft: '#FFE596',
    error: '#8A150F',
    errorSoft: '#FFE0D9',
    vida: '#C22F12',
    vidaOjos: '#FFFFFF',
    vidaVacia: '#7D6420',
  },
  /** Dentro de un bloque oscuro. */
  oscura: { ...oscuro, background: anil },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/** Letra de los títulos y marcadores. Se carga en el diseño raíz. */
export const FuenteTitulo = 'LilitaOne_400Regular';

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radio = { pequeno: 4, medio: 6, grande: 8 } as const;

export const MaxContentWidth = 720;
/** Para formularios. */
export const MaxFormWidth = 480;
/** Lo que baja el calamar de la banda sobre el contenido. */
export const CALAMAR_ASOMA = 28;
