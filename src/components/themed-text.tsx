import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, FuenteTitulo, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?:
    | 'default'
    | 'title'
    | 'small'
    | 'smallBold'
    | 'subtitle'
    | 'heading'
    | 'section'
    | 'link'
    | 'linkPrimary'
    | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return <Text style={[{ color: theme[themeColor ?? 'text'] }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 400,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: 700,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 400,
  },
  title: {
    fontFamily: FuenteTitulo,
    fontSize: 56,
    lineHeight: 58,
  },
  subtitle: {
    fontFamily: FuenteTitulo,
    fontSize: 32,
    lineHeight: 38,
  },
  heading: {
    fontFamily: FuenteTitulo,
    fontSize: 22,
    lineHeight: 28,
  },
  /** Título de un bloque dentro de una pantalla. */
  section: {
    fontFamily: FuenteTitulo,
    fontSize: 28,
    lineHeight: 30,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 14,
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
