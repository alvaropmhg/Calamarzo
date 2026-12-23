import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { Icono } from '@/components/icono';

/**
 * El botón de volver de las cabeceras en la web. El de Expo Router a veces sale negro al
 * cambiar de pantalla, porque dos imágenes comparten el mismo filtro de color.
 */
export const botonAtras = ({ canGoBack }: { canGoBack?: boolean }) =>
  canGoBack ? (
    <Pressable role="button" aria-label="Volver" style={styles.boton} onPress={() => router.back()}>
      <Icono nombre="atras" lado={24} color="onInk" />
    </Pressable>
  ) : null;

const styles = StyleSheet.create({
  boton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
});
