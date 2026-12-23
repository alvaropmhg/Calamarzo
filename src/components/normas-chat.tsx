import { router } from 'expo-router';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { MensajeError } from '@/components/mensaje-error';
import { ThemedText } from '@/components/themed-text';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

/** Para las cuentas de antes de que hubiera normas: hay que aceptarlas para escribir. */
export function NormasChat({ onAceptadas }: { onAceptadas: () => void }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function aceptar() {
    setEnviando(true);
    const { error: fallo } = await supabase.rpc('aceptar_normas');
    setEnviando(false);
    setError(fallo && mensajeDeError(fallo));
    if (!fallo) {
      onAceptadas();
    }
  }

  return (
    <>
      <ThemedText type="small">
        Para escribir tienes que tener 14 años o más y aceptar las normas: sin insultos, odio, acoso
        ni contenido sexual.
      </ThemedText>
      <MensajeError>{error}</MensajeError>
      <Boton titulo="Acepto las normas" cargando={enviando} onPress={aceptar} />
      <Boton titulo="Leer las normas" tipo="secundario" onPress={() => router.push('/normas')} />
    </>
  );
}
