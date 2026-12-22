import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';

import { supabase } from '@/lib/supabase';

type EstadoSesion = { cargando: boolean; sesion: Session | null };

const SesionContext = createContext<EstadoSesion>({ cargando: true, sesion: null });

export function SesionProvider({ children }: PropsWithChildren) {
  const [estado, setEstado] = useState<EstadoSesion>({ cargando: true, sesion: null });

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setEstado({ cargando: false, sesion });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <SesionContext value={estado}>{children}</SesionContext>;
}

export const useSesion = () => use(SesionContext);
