import { Platform, Share } from 'react-native';

/** Copia el código en la web o abre el menú de compartir en el móvil. Devuelve si se ha copiado. */
export async function compartirCodigo(codigo: string, grupo: string) {
  if (Platform.OS === 'web') {
    await navigator.clipboard.writeText(codigo);
    return true;
  }
  await Share.share({ message: `Únete a «${grupo}» en Última Ronda con el código ${codigo}` });
  return false;
}
