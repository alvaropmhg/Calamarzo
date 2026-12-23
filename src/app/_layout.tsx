import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

// Escucha desde el principio si el navegador deja instalar la web.
import '@/lib/pantalla-inicio';

import { AvisoProvider } from '@/components/aviso';
import { FuenteTitulo } from '@/constants/theme';
import { useTemaNavegacion } from '@/hooks/use-tema-navegacion';
import { SesionProvider, useSesion } from '@/lib/sesion';

export { ErrorPantalla as ErrorBoundary } from '@/components/error-pantalla';

/** En estas pantallas, el título va en grande debajo de la barra. */
const NOMBRE = 'Última Ronda';

export default function RootLayout() {
  // Mientras se carga, los títulos salen con la letra del sistema.
  useFonts({ [FuenteTitulo]: BarlowCondensed_800ExtraBold });
  const { tema } = useTemaNavegacion();
  return (
    <ThemeProvider value={tema}>
      <StatusBar style="light" />
      <SesionProvider>
        <AvisoProvider>
          <Navegacion />
        </AvisoProvider>
      </SesionProvider>
    </ThemeProvider>
  );
}

function Navegacion() {
  const { cargando, sesion } = useSesion();
  const { cabecera } = useTemaNavegacion();
  // Mientras se lee la sesión se permiten todas, para no expulsar a nadie al recargar.
  return (
    <Stack screenOptions={cabecera}>
      <Stack.Screen name="index" options={{ headerShown: false, title: 'Última Ronda' }} />
      <Stack.Screen name="+not-found" options={{ title: 'Última Ronda' }} />
      <Stack.Screen name="invitacion" options={{ title: 'Invitación', headerTitle: NOMBRE }} />
      <Stack.Screen name="privacidad" options={{ title: 'Política de privacidad' }} />
      <Stack.Screen name="normas" options={{ title: 'Normas de uso' }} />
      <Stack.Screen name="eliminar-cuenta" options={{ title: 'Eliminar mi cuenta' }} />
      {/* Fuera de los grupos protegidos: el código abre la sesión antes de cambiar la contraseña. */}
      <Stack.Screen name="recuperar" options={{ title: 'Recuperar contraseña', headerTitle: NOMBRE }} />
      <Stack.Protected guard={cargando || !sesion}>
        <Stack.Screen name="registro" options={{ title: 'Crear cuenta', headerTitle: NOMBRE }} />
        <Stack.Screen name="entrar" options={{ title: 'Entrar', headerTitle: NOMBRE }} />
      </Stack.Protected>
      <Stack.Protected guard={cargando || !!sesion}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Última Ronda' }} />
      </Stack.Protected>
    </Stack>
  );
}
