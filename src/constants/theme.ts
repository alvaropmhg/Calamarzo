/** Colores, letras y espacios de toda la app. Cambiar aquí el estilo lo cambia en todas partes. */

import '@/global.css';

import { Platform } from 'react-native';

const cesped = '#15803D';
/** El verde de la grada, de noche. */
const grada = '#0A3322';
const cal = '#FFFFFF';
const tinta = '#0B1A12';
const amarilla = '#FFD91A';

/** Lo que es igual en el modo claro y en el oscuro. */
const comun = {
  /** Contorno de un calamar que ya no sigue, sobre el fondo oscuro. */
  caido: '#6F9A80',
  /** Cabeceras y menú lateral. */
  ink: grada,
  inkBorder: '#1C4D36',
  onInk: cal,
  onInkSecondary: '#B5D3C1',
  /** La hierba, la franja recién cortada y las líneas del campo. */
  cesped,
  franja: '#127237',
  cal,
  /** La tarjeta de quien queda fuera. */
  roja: '#E0162B',
  /** Los ojos de los calamares de las vidas. */
  vidaOjos: cal,
} as const;

const claro = {
  ...comun,
  primary: cesped,
  onPrimary: cal,
  text: tinta,
  textSecondary: '#51615A',
  background: '#EFF3F0',
  backgroundElement: '#FFFFFF',
  backgroundSelected: '#E3EAE5',
  border: '#CBD6CF',
  accent: '#0F6B32',
  primarySoft: '#DCF2E3',
  gold: '#6B5200',
  goldSoft: '#FFF0A3',
  error: '#B80F22',
  errorSoft: '#FDE3E5',
  /** Las vidas que quedan y las gastadas. */
  vida: tinta,
  vidaVacia: '#8A9A91',
} as const;

const oscuro = {
  ...comun,
  primary: '#2FB865',
  onPrimary: '#04150B',
  text: '#F2F7F4',
  textSecondary: '#A9BDB1',
  background: '#07130D',
  backgroundElement: '#10231A',
  backgroundSelected: '#1D3629',
  border: '#2B4A3A',
  accent: '#5FD98E',
  primarySoft: '#143D26',
  gold: amarilla,
  goldSoft: '#3B3407',
  error: '#FFB0B5',
  errorSoft: '#4A151B',
  vida: cal,
  vidaOjos: grada,
  vidaVacia: '#6F9A80',
} as const;

export const Colors = {
  light: claro,
  dark: oscuro,
  /** Sobre el césped. Aquí lo destacado es lo blanco. */
  campo: {
    ...comun,
    caido: '#0B4A25',
    primary: cal,
    onPrimary: tinta,
    text: cal,
    textSecondary: '#EAF7EE',
    background: cesped,
    backgroundElement: cesped,
    backgroundSelected: '#0F6630',
    border: cal,
    accent: cal,
    primarySoft: '#0F6630',
    gold: amarilla,
    goldSoft: '#0F6630',
    error: '#FFE1E3',
    errorSoft: '#7D1020',
    vida: cal,
    vidaOjos: cesped,
    vidaVacia: '#BFE3CB',
  },
  /** Sobre una tarjeta amarilla: falta que hagas algo. */
  amarilla: {
    ...comun,
    primary: tinta,
    onPrimary: cal,
    text: tinta,
    textSecondary: '#40390A',
    background: amarilla,
    backgroundElement: amarilla,
    backgroundSelected: '#FFEE94',
    border: tinta,
    accent: tinta,
    primarySoft: '#FFEE94',
    gold: tinta,
    goldSoft: '#FFEE94',
    error: '#8A0D1B',
    errorSoft: '#FDE3E5',
    vida: tinta,
    vidaOjos: amarilla,
    vidaVacia: '#7A6A00',
  },
  /** La grada de noche. */
  oscura: {
    ...oscuro,
    background: grada,
    primary: cal,
    onPrimary: tinta,
    text: cal,
    textSecondary: '#C3DCCD',
    border: '#5C8A72',
    accent: cal,
    backgroundElement: grada,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/** Letra de los títulos y marcadores. Se carga en el diseño raíz. */
export const FuenteTitulo = 'Anton_400Regular';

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

export const Radio = { pequeno: 10, medio: 12, grande: 16 } as const;

export const MaxContentWidth = 720;
/** Para formularios. */
export const MaxFormWidth = 480;
/** Lo que baja el calamar de la banda sobre el contenido. */
export const CALAMAR_ASOMA = 28;
