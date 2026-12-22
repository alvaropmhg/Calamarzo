import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { Foto } from '@/components/foto';
import { Spacing } from '@/constants/theme';
import { elegirFoto, type CambioFoto } from '@/lib/fotos';

type ElegirFotoProps = {
  nombre: string;
  /** La que hay guardada. */
  uri?: string;
  cambio: CambioFoto;
  onCambio: (cambio: CambioFoto) => void;
};

/** Foto con botones para cambiarla o quitarla. No se guarda hasta que se guarda el formulario. */
export function ElegirFoto({ nombre, uri, cambio, onCambio }: ElegirFotoProps) {
  const visible = cambio === 'quitar' ? undefined : (cambio?.uri ?? uri);

  async function elegir() {
    const elegida = await elegirFoto();
    if (elegida) {
      onCambio({ uri: elegida });
    }
  }

  return (
    <View style={styles.fila}>
      <Foto uri={visible} nombre={nombre} lado={88} />
      <View style={styles.botones}>
        <Boton
          titulo={visible ? 'Cambiar foto' : 'Poner foto'}
          tipo="secundario"
          onPress={elegir}
        />
        {visible && (
          <Boton
            titulo="Quitar foto"
            tipo="secundario"
            onPress={() => onCambio(uri ? 'quitar' : null)}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  botones: { flex: 1, gap: Spacing.two },
});
