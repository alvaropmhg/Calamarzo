import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  escucharPulsadas,
  ponerAlDia,
  verEstado,
  type EstadoNotificaciones,
} from '@/lib/notificaciones';
import { useSesion } from '@/lib/sesion';

/** Cómo están en este dispositivo. Es null hasta saberlo. Se mira al volver a la pantalla. */
export function useEstadoNotificaciones() {
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id;
  const [estado, setEstado] = useState<EstadoNotificaciones | null>(null);
  const mirar = useCallback(async () => {
    if (usuarioId) {
      setEstado(await verEstado(usuarioId));
    }
  }, [usuarioId]);
  useFocusEffect(
    useCallback(() => {
      mirar();
    }, [mirar])
  );
  return { estado, mirar };
}

/** Las pone al día al abrir la app y lleva a la pantalla de la que se pulse. */
export function useNotificaciones() {
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id;
  useEffect(() => {
    if (usuarioId) {
      // Si falla, se repite la próxima vez que se abra.
      ponerAlDia(usuarioId).catch(() => {});
    }
  }, [usuarioId]);
  useEffect(() => escucharPulsadas((ruta) => router.push(ruta as Href, { withAnchor: true })), []);
}
