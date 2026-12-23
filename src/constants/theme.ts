/** Colores, letras y espacios de toda la app. Cambiar aquí el estilo lo cambia en todas partes. */

import '@/global.css';

import { Platform } from 'react-native';

/** Cabecera, menú y bloques destacados: iguales en el modo claro y en el oscuro. */
const marca = {
  /** Contorno de un calamar que ya no sigue, sobre el fondo oscuro. */
  caido: '#56614C',
  ink: '#10160C',
  inkBorder: '#2A3322',
  onInk: '#F6F9F1',
  onInkSecondary: '#AEB8A3',
  primary: '#BDF22C',
  /** El verde de marca, también donde lo destacado es otro color. */
  lima: '#BDF22C',
  onPrimary: '#10160C',
} as const;

const claro = {
  ...marca,
  text: '#12180E',
  textSecondary: '#59624F',
  background: '#F3F5EF',
  backgroundElement: '#FFFFFF',
  backgroundSelected: '#E7EBE0',
  border: '#DBE0D3',
  // El lima no se lee sobre blanco: este es para textos e iconos.
  accent: '#456900',
  primarySoft: '#EAF9C3',
  gold: '#7A5700',
  goldSoft: '#FBEFCB',
  error: '#B3261E',
  errorSoft: '#FBE4E1',
} as const;

const oscuro = {
  ...marca,
  text: '#F6F9F1',
  textSecondary: '#AEB8A3',
  background: '#0A0E07',
  backgroundElement: '#171E12',
  backgroundSelected: '#273020',
  border: '#2A3322',
  accent: '#BDF22C',
  primarySoft: '#26350C',
  gold: '#F2CE6B',
  goldSoft: '#3A2F12',
  error: '#FFB4AB',
  errorSoft: '#43201D',
} as const;

export const Colors = {
  light: claro,
  dark: oscuro,
  /** Dentro de un bloque lima. Aquí lo destacado es lo negro. */
  lima: {
    ...marca,
    primary: marca.ink,
    onPrimary: marca.onInk,
    text: marca.ink,
    textSecondary: '#2C3A10',
    background: marca.primary,
    backgroundElement: marca.primary,
    backgroundSelected: '#DDFB86',
    border: marca.ink,
    accent: marca.ink,
    primarySoft: '#DDFB86',
    gold: marca.ink,
    goldSoft: '#DDFB86',
    error: '#8A150F',
    errorSoft: '#FBE4E1',
  },
  /** Dentro de un bloque oscuro. */
  oscura: { ...oscuro, background: marca.ink },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/** Letra de los títulos y marcadores. Se carga en el diseño raíz. */
export const FuenteTitulo = 'BarlowCondensed_800ExtraBold';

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

export const Radio = { pequeno: 10, medio: 14, grande: 20 } as const;

export const MaxContentWidth = 720;
/** Para formularios. */
export const MaxFormWidth = 480;
/** Lo que baja el calamar de la banda sobre el contenido. */
export const CALAMAR_ASOMA = 28;
