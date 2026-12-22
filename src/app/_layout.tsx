import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { SesionProvider, useSesion } from '@/lib/sesion';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SesionProvider>
        <Navegacion />
      </SesionProvider>
    </ThemeProvider>
  );
}

function Navegacion() {
  const { cargando, sesion } = useSesion();
  // Mientras se lee la sesión se permiten todas, para no expulsar a nadie al recargar.
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false, title: 'Última Ronda' }} />
      <Stack.Protected guard={cargando || !sesion}>
        <Stack.Screen name="registro" options={{ title: 'Crear cuenta' }} />
        <Stack.Screen name="entrar" options={{ title: 'Entrar' }} />
      </Stack.Protected>
      <Stack.Protected guard={cargando || !!sesion}>
        <Stack.Screen name="grupos/index" options={{ title: 'Mis grupos' }} />
        <Stack.Screen name="grupos/nuevo" options={{ title: 'Crear grupo' }} />
        <Stack.Screen name="grupos/unirse" options={{ title: 'Unirse a un grupo' }} />
        <Stack.Screen name="grupos/ver" options={{ title: 'Grupo' }} />
        <Stack.Screen name="grupos/juego" options={{ title: 'Juego' }} />
        <Stack.Screen name="grupos/chat" options={{ title: 'Chat' }} />
        <Stack.Screen name="calendario" options={{ title: 'Calendario de LaLiga' }} />
        <Stack.Screen name="perfil" options={{ title: 'Mi perfil' }} />
      </Stack.Protected>
    </Stack>
  );
}
