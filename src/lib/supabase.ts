import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/lib/database.types';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const clave = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const hayBaseDeDatos = Boolean(url && clave);

const esWeb = Platform.OS === 'web';

export const supabase = createClient<Database>(
  url || 'http://localhost:54321',
  clave || 'sin-configurar',
  {
    auth: {
      // En la web, Supabase ya usa el localStorage del navegador.
      storage: esWeb ? undefined : localStorage,
      persistSession: true,
      autoRefreshToken: true,
      // El enlace para confirmar el email vuelve a la web con la sesión en la dirección.
      detectSessionInUrl: esWeb,
    },
  }
);

if (!esWeb) {
  AppState.addEventListener('change', (estado) => {
    if (estado === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
