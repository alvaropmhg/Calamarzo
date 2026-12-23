import { DarkTheme, DefaultTheme } from 'expo-router';
import { Platform } from 'react-native';

import { botonAtras } from '@/components/boton-atras';
import { FuenteTitulo } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

/** Los colores de la app para el menú y las cabeceras. */
export function useTemaNavegacion() {
  const theme = useTheme();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  return {
    tema: {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.primary,
        background: theme.background,
        card: theme.ink,
        text: theme.onInk,
        border: theme.inkBorder,
      },
    },
    cabecera: {
      headerStyle: { backgroundColor: theme.ink },
      headerTintColor: theme.onInk,
      headerTitleStyle: { fontFamily: FuenteTitulo, fontSize: 24 },
      headerShadowVisible: false,
      headerLeft: Platform.OS === 'web' ? botonAtras : undefined,
    },
  };
}
