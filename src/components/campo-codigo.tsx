import { useState, type PropsWithChildren } from 'react';

import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { mensajeDeError } from '@/lib/errores';

type CampoCodigoProps = PropsWithChildren<{
  value: string;
  onChangeText: (codigo: string) => void;
  /** Vuelve a enviar el email. */
  reenviar: () => Promise<{ error: { code?: string; message: string } | null }>;
  onError: (mensaje: string | null) => void;
}>;

/** El código que llega por email y, debajo del contenido, un botón para pedir otro. */
export function CampoCodigo({
  value,
  onChangeText,
  reenviar,
  onError,
  children,
}: CampoCodigoProps) {
  const [enviando, setEnviando] = useState(false);
  const [reenviado, setReenviado] = useState(false);

  async function pedirOtro() {
    onError(null);
    setReenviado(false);
    setEnviando(true);
    const { error } = await reenviar();
    setEnviando(false);
    if (error) {
      onError(mensajeDeError(error));
    } else {
      onChangeText('');
      setReenviado(true);
    }
  }

  return (
    <>
      <Campo
        etiqueta="Código"
        ayuda={
          reenviado
            ? 'Te hemos enviado otro código. El anterior ya no vale.'
            : 'Si no lo ves, mira en la carpeta de spam.'
        }
        value={value}
        onChangeText={(texto) => onChangeText(texto.replace(/\D/g, ''))}
        autoComplete="one-time-code"
        inputMode="numeric"
      />
      {children}
      <Boton
        titulo={enviando ? 'Enviando…' : 'Enviar otro código'}
        tipo="secundario"
        cargando={enviando}
        onPress={pedirOtro}
      />
    </>
  );
}
