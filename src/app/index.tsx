import { Redirect, router } from 'expo-router';
import type { Metadata } from 'expo-router/server';

import { Boton } from '@/components/boton';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useSesion } from '@/lib/sesion';

export function generateMetadata(): Metadata {
  return {
    title: 'Última Ronda',
    description: 'Elige un equipo cada jornada y aguanta hasta el final.',
  };
}

const REGLAS = [
  {
    titulo: 'Elige un equipo cada jornada',
    texto: 'No puedes repetir equipo dentro de la misma edición.',
  },
  {
    titulo: 'Si gana, sigues',
    texto: 'Cada grupo decide si el empate también te mantiene dentro.',
  },
  {
    titulo: 'Si pierde, quedas eliminado',
    texto: 'Cada grupo juega una edición por temporada.',
  },
];

export default function InicioScreen() {
  const { sesion } = useSesion();
  if (sesion) {
    return <Redirect href="/grupos" />;
  }

  return (
    <Pantalla sinCabecera>
      <ThemedText type="title" role="heading" aria-level={1}>
        Última Ronda
      </ThemedText>
      <ThemedText themeColor="textSecondary">
        Elige un equipo cada jornada y aguanta hasta el final.
      </ThemedText>
      <Boton titulo="Crear cuenta" onPress={() => router.push('/registro')} />
      <Boton titulo="Ya tengo cuenta" secundario onPress={() => router.push('/entrar')} />
      {REGLAS.map((regla) => (
        <Tarjeta key={regla.titulo} titulo={regla.titulo}>
          <ThemedText themeColor="textSecondary">{regla.texto}</ThemedText>
        </Tarjeta>
      ))}
    </Pantalla>
  );
}
