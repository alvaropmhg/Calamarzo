import { useSyncExternalStore } from 'react';
import { Dimensions } from 'react-native';

const ANCHO_ESCRITORIO = 900;

function suscribir(alCambiar: () => void) {
  const suscripcion = Dimensions.addEventListener('change', alCambiar);
  return () => suscripcion.remove();
}

/** Si hay sitio para el menú lateral. Al generar la web siempre empieza como en el móvil. */
export const useEsAncho = () =>
  useSyncExternalStore(
    suscribir,
    () => Dimensions.get('window').width >= ANCHO_ESCRITORIO,
    () => false
  );
