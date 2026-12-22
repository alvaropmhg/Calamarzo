import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { Foto } from '@/components/foto';
import { MensajeError } from '@/components/mensaje-error';
import { Spacing } from '@/constants/theme';
import { elegirFoto, quitarFoto, subirFoto } from '@/lib/fotos';

type EditarFotoProps = {
  ruta: string;
  uri?: string;
  nombre: string;
  /** Cómo se llama en los botones: «foto» o «imagen». */
  que: 'foto' | 'imagen';
  onCambio: () => void;
};

/** La foto en grande, con botones para ponerla, cambiarla y quitarla. */
export function EditarFoto({ ruta, uri, nombre, que, onCambio }: EditarFotoProps) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(cambio: () => Promise<string | null>) {
    setError(null);
    setGuardando(true);
    const fallo = await cambio();
    setGuardando(false);
    setError(fallo);
    if (!fallo) {
      onCambio();
    }
  }

  async function elegir() {
    const elegida = await elegirFoto();
    if (elegida) {
      await guardar(() => subirFoto(ruta, elegida));
    }
  }

  return (
    <View style={styles.bloque}>
      <Foto uri={uri} nombre={nombre} lado={96} />
      <MensajeError>{error}</MensajeError>
      <View style={styles.botones}>
        <Boton
          titulo={guardando ? 'Guardando…' : `${uri ? 'Cambiar' : 'Poner'} ${que}`}
          secundario
          disabled={guardando}
          onPress={elegir}
        />
        {uri && (
          <Boton
            titulo={`Quitar ${que}`}
            secundario
            disabled={guardando}
            onPress={() => guardar(() => quitarFoto(ruta))}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bloque: { alignItems: 'flex-start', gap: Spacing.three },
  botones: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
