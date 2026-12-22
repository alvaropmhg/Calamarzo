import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { mensajeDeError } from '@/lib/errores';
import { memoria } from '@/lib/memoria';
import { useSesion } from '@/lib/sesion';

type Respuesta = { data: unknown; error: { code?: string; message: string } | null };

/**
 * Pide datos cada vez que se abre la pantalla, cuando ya hay sesión, y al llamar a `recargar`.
 * `consulta` debe ser estable: una función de fuera del componente o con useCallback.
 * `clave` identifica los datos, para enseñar los últimos mientras llegan los nuevos.
 * Con `sinSesion` también pide los datos a quien no ha entrado.
 */
export function useConsulta<R extends Respuesta>(
  consulta: () => PromiseLike<R>,
  clave: string,
  { sinSesion = false } = {}
) {
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id;
  const [recibidos, setRecibidos] = useState<{ clave: string; datos: R['data'] } | null>(null);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!usuarioId && !sinSesion) {
        return;
      }
      let vigente = true;
      consulta().then((respuesta) => {
        if (!vigente) {
          return;
        }
        setError(respuesta.error ? mensajeDeError(respuesta.error) : null);
        if (!respuesta.error) {
          memoria.set(clave, respuesta.data);
          setRecibidos({ clave, datos: respuesta.data });
        }
      });
      return () => {
        vigente = false;
      };
      // `version` solo sirve para repetir la consulta.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [consulta, clave, usuarioId, sinSesion, version])
  );

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  const datos: R['data'] | null =
    recibidos?.clave === clave ? recibidos.datos : ((memoria.get(clave) as R['data']) ?? null);
  return { datos, error, recargar };
}
