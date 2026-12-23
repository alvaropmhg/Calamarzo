import { router, useFocusEffect, type Href } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback } from 'react';

import { Cargando } from '@/components/estado';
import { Pantalla } from '@/components/pantalla';
import { Portada } from '@/components/portada';
import { invitacionPendiente } from '@/lib/invitacion';
import { useSesion } from '@/lib/sesion';

export function generateMetadata(): Metadata {
  return {
    title: 'Última Ronda',
    description: 'Elige un equipo cada jornada y aguanta hasta el final.',
  };
}

/** A dónde va quien ya ha entrado: a la invitación que dejó a medias o a sus grupos. */
function destino(): Href {
  const codigo = invitacionPendiente.leer();
  return codigo ? { pathname: '/invitacion', params: { codigo } } : '/grupos';
}

export default function InicioScreen() {
  const { sesion } = useSesion();
  const conSesion = sesion !== null;
  useFocusEffect(
    useCallback(() => {
      if (!conSesion) {
        return;
      }
      // Espera a que la navegación permita las pantallas con sesión. <Redirect> cambia de pantalla
      // antes, el cambio se pierde y al entrar se queda en blanco.
      const espera = setTimeout(() => router.replace(destino()));
      return () => clearTimeout(espera);
    }, [conSesion])
  );
  if (conSesion) {
    return (
      <Pantalla sinCabecera>
        <Cargando />
      </Pantalla>
    );
  }

  return <Portada />;
}
