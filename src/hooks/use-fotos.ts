import { useCallback } from 'react';

import { useConsulta } from '@/hooks/use-consulta';
import { pedirFotos } from '@/lib/fotos';

/** Enlaces de las fotos de esas rutas. Sin foto, o si no se pueden cargar, se ve la inicial. */
export function useFotos(rutas: string[]) {
  // Un texto, para que la consulta solo cambie si cambian las rutas.
  const clave = rutas.join(',');
  const pedir = useCallback(() => pedirFotos(clave ? clave.split(',') : []), [clave]);
  const { datos, recargar } = useConsulta(pedir, `fotos:${clave}`);
  return { fotos: datos ?? {}, recargar };
}
