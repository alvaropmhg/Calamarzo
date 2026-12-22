import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { mensajeDeError } from '@/lib/errores';
import { useSesion } from '@/lib/sesion';

type Respuesta<T> = { data: T | null; error: { code?: string; message: string } | null };

/**
 * Pide datos cada vez que se abre la pantalla, cuando ya hay sesión.
 * `consulta` debe ser estable: una función de fuera del componente o con useCallback.
 */
export function useConsulta<T>(consulta: () => PromiseLike<Respuesta<T>>) {
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id;
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!usuarioId) {
        return;
      }
      let vigente = true;
      consulta().then((respuesta) => {
        if (!vigente) {
          return;
        }
        setError(respuesta.error ? mensajeDeError(respuesta.error) : null);
        if (!respuesta.error) {
          setDatos(respuesta.data);
        }
      });
      return () => {
        vigente = false;
      };
    }, [consulta, usuarioId])
  );

  return { datos, error };
}
