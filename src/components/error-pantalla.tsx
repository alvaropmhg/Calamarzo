import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { Cargando, Vacio } from '@/components/estado';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ULTIMA_RECARGA = 'ultima-recarga';
const DIEZ_SEGUNDOS = 10 * 1000;

/**
 * Cada pantalla de la web se descarga al abrirla. Al publicar una versión nueva desaparecen los
 * archivos de la anterior, y a quien la tenía abierta le falla la descarga: recargar lo arregla.
 * Si acaba de recargar y sigue fallando, no se repite.
 */
function convieneRecargar(error: Error) {
  return (
    Platform.OS === 'web' &&
    error.name === 'AsyncRequireError' &&
    navigator.onLine &&
    Date.now() - Number(sessionStorage.getItem(ULTIMA_RECARGA)) > DIEZ_SEGUNDOS
  );
}

/** Lo que se ve si una pantalla falla, en lugar de quedarse en blanco. */
export function ErrorPantalla({ error, retry }: ErrorBoundaryProps) {
  const theme = useTheme();
  const [recargando] = useState(() => convieneRecargar(error));

  useEffect(() => {
    if (recargando) {
      sessionStorage.setItem(ULTIMA_RECARGA, String(Date.now()));
      window.location.reload();
    }
  }, [recargando]);

  return (
    <View style={[styles.pagina, { backgroundColor: theme.background }]}>
      {recargando ? (
        <Cargando />
      ) : (
        <Vacio
          icono="campana"
          titulo="Algo ha fallado"
          texto="Comprueba tu conexión y vuelve a intentarlo.">
          <Boton
            titulo="Volver a intentarlo"
            onPress={() => (Platform.OS === 'web' ? window.location.reload() : retry())}
          />
        </Vacio>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pagina: { flex: 1, justifyContent: 'center', padding: Spacing.four },
});
