import { Boton } from '@/components/boton';
import { MensajeError } from '@/components/mensaje-error';
import { ThemedText } from '@/components/themed-text';

type GuardarProps = {
  hayCambios: boolean;
  guardando: boolean;
  error: string | null;
  onGuardar: () => void;
};

/** Pie de los formularios de ajustes. */
export function Guardar({ hayCambios, guardando, error, onGuardar }: GuardarProps) {
  return (
    <>
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo={guardando ? 'Guardando…' : 'Guardar cambios'}
        cargando={guardando}
        disabled={!hayCambios}
        onPress={onGuardar}
      />
      <ThemedText type="small" themeColor="textSecondary" style={{ textAlign: 'center' }}>
        {hayCambios ? 'Tienes cambios sin guardar.' : 'No hay cambios que guardar.'}
      </ThemedText>
    </>
  );
}
