import { Stack } from 'expo-router';

import { useTemaNavegacion } from '@/hooks/use-tema-navegacion';

// Al abrir un enlace directo, «atrás» lleva al perfil.
export const unstable_settings = { anchor: 'index' };

export default function PerfilLayout() {
  const { cabecera } = useTemaNavegacion();
  return (
    <Stack screenOptions={cabecera}>
      <Stack.Screen name="index" options={{ title: 'Mi perfil', headerShown: false }} />
      <Stack.Screen name="ajustes" options={{ title: 'Ajustes del perfil' }} />
      <Stack.Screen name="notificaciones" options={{ title: 'Notificaciones' }} />
      <Stack.Screen name="logros" options={{ title: 'Logros' }} />
      <Stack.Screen name="bloqueados" options={{ title: 'Personas bloqueadas' }} />
      <Stack.Screen name="moderacion" options={{ title: 'Denuncias' }} />
      <Stack.Screen name="contrasena" options={{ title: 'Cambiar contraseña' }} />
    </Stack>
  );
}
