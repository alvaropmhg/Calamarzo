import { usePathname } from 'expo-router';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

/** Los últimos avisos de la persona que ha entrado. */
export const pedirAvisos = () =>
  supabase
    .from('avisos')
    .select('id, tipo, mensaje, leido, created_at, grupo_id, jornada')
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(50);

export type Aviso = NonNullable<Awaited<ReturnType<typeof pedirAvisos>>['data']>[number];

const SinLeerContext = createContext({ sinLeer: 0, contar: () => {} });

const UN_MINUTO = 60 * 1000;

/** Cuenta los avisos sin leer al cambiar de pantalla y cada minuto. */
export function SinLeerProvider({ children }: PropsWithChildren) {
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id;
  const ruta = usePathname();
  const [sinLeer, setSinLeer] = useState(0);

  const contar = useCallback(() => {
    supabase
      .from('avisos')
      .select('id', { count: 'exact', head: true })
      .eq('leido', false)
      .then(({ count, error }) => {
        // Si falla, se queda el número anterior y se cuenta otra vez dentro de un minuto.
        if (!error) {
          setSinLeer(count ?? 0);
        }
      });
  }, []);

  useEffect(() => {
    if (!usuarioId) {
      return;
    }
    contar();
    const reloj = setInterval(contar, UN_MINUTO);
    return () => clearInterval(reloj);
  }, [usuarioId, ruta, contar]);

  const valor = useMemo(() => ({ sinLeer, contar }), [sinLeer, contar]);
  return <SinLeerContext value={valor}>{children}</SinLeerContext>;
}

export const useSinLeer = () => use(SinLeerContext);
