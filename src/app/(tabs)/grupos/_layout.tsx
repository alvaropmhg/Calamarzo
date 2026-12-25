import { Stack } from 'expo-router';

import { useTemaNavegacion } from '@/hooks/use-tema-navegacion';

// Al abrir un enlace directo, «atrás» lleva a la lista de grupos.
export const unstable_settings = { anchor: 'index' };

export default function GruposLayout() {
  const { cabecera } = useTemaNavegacion();
  return (
    <Stack screenOptions={cabecera}>
      <Stack.Screen name="index" options={{ title: 'Mis grupos', headerShown: false }} />
      <Stack.Screen name="nuevo" options={{ title: 'Crear grupo' }} />
      <Stack.Screen name="unirse" options={{ title: 'Unirse a un grupo' }} />
      <Stack.Screen name="ver" options={{ title: 'Grupo' }} />
      <Stack.Screen name="jornada" options={{ title: 'Resumen de la jornada' }} />
      <Stack.Screen name="historial" options={{ title: 'Juego terminado' }} />
      <Stack.Screen name="ajustes" options={{ title: 'Ajustes del grupo' }} />
    </Stack>
  );
}
